#!/usr/bin/env python3
"""Stickman Duelist – kleiner LAN-Server.

Liefert das Spiel per HTTP aus und vermittelt WebSocket-Nachrichten
zwischen Host und Mitspielern im selben WLAN. Nur Python-Standardbibliothek.

Start:  python3 server.py [PORT]      (Standard-Port 8765)
"""
import asyncio, base64, hashlib, json, mimetypes, os, random, socket, struct, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'web')
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'
rooms = {}          # code -> {'host': Conn, 'clients': {id: Conn}, 'next': int}


class Conn:
    def __init__(self, r, w):
        self.r, self.w = r, w
        self.room = None
        self.id = None
        self.is_host = False
        self.lock = asyncio.Lock()

    async def send(self, data):
        if isinstance(data, (dict, list)):
            data = json.dumps(data, separators=(',', ':'))
        raw = data.encode('utf-8')
        n = len(raw)
        hdr = bytearray([0x81])
        if n < 126:
            hdr.append(n)
        elif n < 65536:
            hdr.append(126); hdr += struct.pack('>H', n)
        else:
            hdr.append(127); hdr += struct.pack('>Q', n)
        try:
            async with self.lock:
                self.w.write(bytes(hdr) + raw)
                await self.w.drain()
        except Exception:
            pass

    async def recv(self):
        buf = bytearray()
        while True:
            h = await self.r.readexactly(2)
            fin, op = h[0] & 0x80, h[0] & 0x0F
            masked, n = h[1] & 0x80, h[1] & 0x7F
            if n == 126:
                n = struct.unpack('>H', await self.r.readexactly(2))[0]
            elif n == 127:
                n = struct.unpack('>Q', await self.r.readexactly(8))[0]
            if n > 4_000_000:
                return None
            mask = await self.r.readexactly(4) if masked else b''
            payload = await self.r.readexactly(n)
            if masked and n:
                m = (mask * (n // 4 + 1))[:n]
                payload = (int.from_bytes(payload, 'big') ^ int.from_bytes(m, 'big')).to_bytes(n, 'big')
            if op == 8:
                return None
            if op == 9:      # Ping -> Pong
                async with self.lock:
                    self.w.write(bytes([0x8A, len(payload)]) + payload); await self.w.drain()
                continue
            if op in (0, 1):
                buf += payload
                if fin:
                    return buf.decode('utf-8', 'replace')


async def relay(c):
    while True:
        txt = await c.recv()
        if txt is None:
            return
        try:
            msg = json.loads(txt)
        except Exception:
            continue
        t = msg.get('t')
        if t == 'host':
            code = str(random.randint(1000, 9999))
            while code in rooms:
                code = str(random.randint(1000, 9999))
            rooms[code] = {'host': c, 'clients': {}, 'next': 1}
            c.room, c.is_host = code, True
            await c.send({'t': 'room', 'code': code})
            print(f'[LAN] Raum {code} erstellt')
        elif t == 'join':
            room = rooms.get(str(msg.get('code', '')))
            if not room:
                await c.send({'t': 'err', 'msg': 'Raum nicht gefunden'}); continue
            if len(room['clients']) >= 31:
                await c.send({'t': 'err', 'msg': 'Raum ist voll'}); continue
            c.id = room['next']; room['next'] += 1
            c.room = str(msg.get('code'))
            room['clients'][c.id] = c
            await c.send({'t': 'joinok', 'id': c.id})
            players = msg.get('players') if isinstance(msg.get('players'), list) else []
            await room['host'].send({'t': 'joined', 'id': c.id, 'name': str(msg.get('name', 'Gast'))[:16],
                                     'color': str(msg.get('color', '#fff'))[:9], 'hat': str(msg.get('hat', 'none'))[:12],
                                     'players': players[:2]})
            print(f'[LAN] Gerät {c.id} ist Raum {c.room} beigetreten')
        else:
            room = rooms.get(c.room)
            if not room:
                continue
            if c.is_host:
                to = msg.get('to')
                targets = [room['clients'][to]] if to in room['clients'] else list(room['clients'].values())
                for cl in targets:
                    await cl.send(txt)
            else:
                msg['id'] = c.id
                await room['host'].send(msg)


async def cleanup(c):
    room = rooms.get(c.room)
    if not room:
        return
    if c.is_host:
        for cl in room['clients'].values():
            await cl.send({'t': 'hostleft'})
        rooms.pop(c.room, None)
        print(f'[LAN] Raum {c.room} geschlossen')
    elif c.id in room['clients']:
        room['clients'].pop(c.id, None)
        await room['host'].send({'t': 'left', 'id': c.id})


async def handle(reader, writer):
    try:
        head = await asyncio.wait_for(reader.readuntil(b'\r\n\r\n'), 10)
    except Exception:
        writer.close(); return
    lines = head.decode('latin-1').split('\r\n')
    try:
        method, path, _ = lines[0].split(' ', 2)
    except ValueError:
        writer.close(); return
    hdrs = {}
    for ln in lines[1:]:
        if ':' in ln:
            k, v = ln.split(':', 1); hdrs[k.strip().lower()] = v.strip()
    path = path.split('?', 1)[0]
    if path == '/ws' and hdrs.get('upgrade', '').lower() == 'websocket':
        key = hdrs.get('sec-websocket-key', '')
        acc = base64.b64encode(hashlib.sha1((key + GUID).encode()).digest()).decode()
        writer.write(('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
                      f'Sec-WebSocket-Accept: {acc}\r\n\r\n').encode())
        await writer.drain()
        c = Conn(reader, writer)
        try:
            await relay(c)
        except (asyncio.IncompleteReadError, ConnectionError):
            pass
        finally:
            await cleanup(c)
            writer.close()
        return
    if method != 'GET':
        writer.write(b'HTTP/1.1 405 Method Not Allowed\r\nContent-Length: 0\r\n\r\n'); await writer.drain(); writer.close(); return
    if path == '/':
        path = '/index.html'
    fp = os.path.normpath(os.path.join(ROOT, path.lstrip('/')))
    if not fp.startswith(ROOT + os.sep) or not os.path.isfile(fp):
        writer.write(b'HTTP/1.1 404 Not Found\r\nContent-Length: 9\r\n\r\nNot found'); await writer.drain(); writer.close(); return
    with open(fp, 'rb') as f:
        body = f.read()
    ct = mimetypes.guess_type(fp)[0] or 'application/octet-stream'
    if ct.startswith('text/') or ct.endswith('javascript'):
        ct += '; charset=utf-8'
    writer.write(f'HTTP/1.1 200 OK\r\nContent-Type: {ct}\r\nContent-Length: {len(body)}\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n'.encode() + body)
    await writer.drain()
    writer.close()


def lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(('10.255.255.255', 1)); ip = s.getsockname()[0]; s.close(); return ip
    except Exception:
        return '127.0.0.1'


async def main():
    srv = await asyncio.start_server(handle, '0.0.0.0', PORT)
    print(f'Stickman Duelist läuft:  http://localhost:{PORT}   |   im WLAN:  http://{lan_ip()}:{PORT}')
    async with srv:
        await srv.serve_forever()

if __name__ == '__main__':
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
