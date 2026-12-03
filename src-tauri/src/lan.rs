//! Eingebauter LAN-Server: liefert das Spiel per HTTP aus und vermittelt
//! WebSocket-Nachrichten zwischen Host und Mitspielern (Gegenstück zu server.py).
use std::{collections::HashMap, sync::Arc};

use futures_util::{SinkExt, StreamExt};
use serde_json::{json, Value};
use tauri::AppHandle;
use tokio::{
    io::{AsyncReadExt, AsyncWriteExt},
    net::{TcpListener, TcpStream},
    sync::{mpsc, Mutex, OnceCell},
};
use tokio_tungstenite::{tungstenite::Message, WebSocketStream};

pub const PORT: u16 = 8765;
type Tx = mpsc::UnboundedSender<String>;

struct Room {
    host: Tx,
    clients: HashMap<u64, Tx>,
    next: u64,
}

#[derive(Default)]
struct State {
    rooms: HashMap<String, Room>,
}

static STARTED: OnceCell<()> = OnceCell::const_new();

pub fn lan_ip() -> String {
    std::net::UdpSocket::bind("0.0.0.0:0")
        .and_then(|s| {
            s.connect("10.255.255.255:1")?;
            s.local_addr()
        })
        .map(|a| a.ip().to_string())
        .unwrap_or_else(|_| "127.0.0.1".into())
}

pub async fn start(app: AppHandle) -> Result<String, String> {
    STARTED
        .get_or_try_init(|| async {
            match TcpListener::bind(("0.0.0.0", PORT)).await {
                Ok(listener) => {
                    let state = Arc::new(Mutex::new(State::default()));
                    tauri::async_runtime::spawn(async move {
                        loop {
                            if let Ok((s, _)) = listener.accept().await {
                                let st = state.clone();
                                let app = app.clone();
                                tauri::async_runtime::spawn(async move {
                                    let _ = handle(s, st, app).await;
                                });
                            }
                        }
                    });
                    Ok(())
                }
                // Läuft schon ein Server (z. B. server.py) auf dem Port, wird der einfach mitbenutzt.
                Err(e) if e.kind() == std::io::ErrorKind::AddrInUse => Ok(()),
                Err(e) => Err(format!("LAN-Server konnte Port {PORT} nicht öffnen: {e}")),
            }
        })
        .await?;
    Ok(lan_ip())
}

async fn handle(s: TcpStream, st: Arc<Mutex<State>>, app: AppHandle) -> std::io::Result<()> {
    let mut buf = [0u8; 2048];
    let n = s.peek(&mut buf).await?;
    let head = String::from_utf8_lossy(&buf[..n]).to_string();
    let path = head
        .split_whitespace()
        .nth(1)
        .unwrap_or("/")
        .split('?')
        .next()
        .unwrap_or("/")
        .to_string();
    if path == "/ws" {
        if let Ok(ws) = tokio_tungstenite::accept_async(s).await {
            ws_conn(ws, st).await;
        }
        return Ok(());
    }
    serve(s, &path, &app).await
}

async fn serve(mut s: TcpStream, path: &str, app: &AppHandle) -> std::io::Result<()> {
    let mut tmp = [0u8; 4096];
    let _ = s.read(&mut tmp).await?;
    let p = if path == "/" { "index.html".to_string() } else { path.trim_start_matches('/').to_string() };
    match app.asset_resolver().get(p) {
        Some(asset) => {
            let ct = &asset.mime_type;
            let hdr = format!(
                "HTTP/1.1 200 OK\r\nContent-Type: {ct}\r\nContent-Length: {}\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n",
                asset.bytes.len()
            );
            s.write_all(hdr.as_bytes()).await?;
            s.write_all(&asset.bytes).await?;
        }
        None => {
            s.write_all(b"HTTP/1.1 404 Not Found\r\nContent-Length: 9\r\nConnection: close\r\n\r\nNot found").await?;
        }
    }
    s.flush().await
}

/// Bis zu zwei Spieler-Looks eines beitretenden Geräts (Inhalt prüft der Host).
fn players(v: &Value) -> Value {
    match v.as_array() {
        Some(a) => Value::Array(a.iter().take(2).cloned().collect()),
        None => Value::Array(vec![]),
    }
}

fn short(v: &Value, max: usize, def: &str) -> String {
    v.as_str().unwrap_or(def).chars().take(max).collect()
}

async fn ws_conn(ws: WebSocketStream<TcpStream>, st: Arc<Mutex<State>>) {
    let (mut sink, mut stream) = ws.split();
    let (tx, mut rx) = mpsc::unbounded_channel::<String>();
    let writer = tauri::async_runtime::spawn(async move {
        while let Some(m) = rx.recv().await {
            if sink.send(Message::text(m)).await.is_err() {
                break;
            }
        }
    });
    let mut room: Option<String> = None;
    let mut id: u64 = 0;
    let mut is_host = false;

    while let Some(Ok(msg)) = stream.next().await {
        let txt = match msg {
            Message::Text(t) => t,
            Message::Close(_) => break,
            _ => continue,
        };
        let Ok(v) = serde_json::from_str::<Value>(&txt) else { continue };
        let mut s = st.lock().await;
        match v["t"].as_str().unwrap_or("") {
            "host" => {
                let code = loop {
                    let c = format!("{}", 1000 + rand::random::<u16>() % 9000);
                    if !s.rooms.contains_key(&c) {
                        break c;
                    }
                };
                s.rooms.insert(code.clone(), Room { host: tx.clone(), clients: HashMap::new(), next: 1 });
                room = Some(code.clone());
                is_host = true;
                let _ = tx.send(json!({"t": "room", "code": code}).to_string());
            }
            "join" => {
                let code = match &v["code"] {
                    Value::String(c) => c.trim().to_string(),
                    other => other.to_string(),
                };
                match s.rooms.get_mut(&code) {
                    None => {
                        let _ = tx.send(json!({"t": "err", "msg": "Raum nicht gefunden"}).to_string());
                    }
                    Some(r) if r.clients.len() >= 15 => {
                        let _ = tx.send(json!({"t": "err", "msg": "Raum ist voll"}).to_string());
                    }
                    Some(r) => {
                        id = r.next;
                        r.next += 1;
                        r.clients.insert(id, tx.clone());
                        room = Some(code);
                        let _ = tx.send(json!({"t": "joinok", "id": id}).to_string());
                        let _ = r.host.send(
                            json!({"t": "joined", "id": id, "name": short(&v["name"], 16, "Gast"),
                                   "color": short(&v["color"], 9, "#fff"), "hat": short(&v["hat"], 12, "none"),
                                   "players": players(&v["players"])})
                            .to_string(),
                        );
                    }
                }
            }
            _ => {
                if let Some(r) = room.as_ref().and_then(|c| s.rooms.get(c)) {
                    if is_host {
                        match v["to"].as_u64() {
                            Some(to) => {
                                if let Some(c) = r.clients.get(&to) {
                                    let _ = c.send(txt.clone());
                                }
                            }
                            None => {
                                for c in r.clients.values() {
                                    let _ = c.send(txt.clone());
                                }
                            }
                        }
                    } else {
                        let mut v2 = v.clone();
                        v2["id"] = json!(id);
                        let _ = r.host.send(v2.to_string());
                    }
                }
            }
        }
    }

    let mut s = st.lock().await;
    if let Some(code) = room {
        if is_host {
            if let Some(r) = s.rooms.remove(&code) {
                for c in r.clients.values() {
                    let _ = c.send(json!({"t": "hostleft"}).to_string());
                }
            }
        } else if let Some(r) = s.rooms.get_mut(&code) {
            r.clients.remove(&id);
            let _ = r.host.send(json!({"t": "left", "id": id}).to_string());
        }
    }
    drop(s);
    writer.abort();
}
