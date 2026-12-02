mod lan;

/// Startet den eingebauten LAN-Server (einmalig) und liefert die WLAN-IP dieses Geräts.
#[tauri::command]
async fn lan_start(app: tauri::AppHandle) -> Result<String, String> {
    lan::start(app).await
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![lan_start])
        .run(tauri::generate_context!())
        .expect("Stickman Duelist konnte nicht gestartet werden");
}
