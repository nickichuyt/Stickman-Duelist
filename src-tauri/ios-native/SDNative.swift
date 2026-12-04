// Stickman Duelist – natives Rendering für iOS/iPadOS (Swift + Metal).
//
// Hängt sich beim Start hinter die WebView der Tauri-App, macht die WebView durchsichtig und empfängt
// pro Bild eine Liste einfacher Zeichenbefehle (siehe web/js/native.js) über den Message-Handler "sdRender".
// Daraus werden Dreiecke erzeugt und mit Metal gezeichnet. Texte, Menüs und Spiellogik bleiben in JavaScript.
//
// Befehle (Koordinaten in Bildschirm-Punkten):
//   0, breite, höhe                          Bildanfang
//   1, farbe, n, x1,y1 … xn,yn               gefülltes Polygon
//   2, farbe, dicke, geschlossen, rund, n, … Linienzug
//   3, farbe, cx, cy, r                      gefüllter Kreis
//   5, farbeOben, farbeUnten, 4 Eckpunkte    Viereck mit Verlauf
//   6, textur, deckkraft, 4 × (x, y, u, v)   Viereck mit Bild (Bilder kommen vorher über "sdTex")
// Farbe = r·2^24 + g·2^16 + b·2^8 + a

import UIKit
import WebKit
import MetalKit
import simd

@objc(SDNative)
public final class SDNative: NSObject {
    private static var renderer: SDRenderer?
    private static var tries = 0

    /// Wird aus main.mm vor dem Start der App aufgerufen.
    @objc public static func install() {
        DispatchQueue.main.async { poll() }
    }

    private static func poll() {
        if renderer != nil { return }
        if let wv = findWebView() { attach(wv); return }
        tries += 1
        if tries < 160 {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { poll() }
        } else {
            NSLog("SDNative: keine WebView gefunden – Canvas-Rendering bleibt aktiv")
        }
    }

    private static func findWebView() -> WKWebView? {
        for scene in UIApplication.shared.connectedScenes {
            guard let ws = scene as? UIWindowScene else { continue }
            for w in ws.windows {
                if let v = search(w) { return v }
            }
        }
        return nil
    }

    private static func search(_ v: UIView) -> WKWebView? {
        if let w = v as? WKWebView { return w }
        for s in v.subviews {
            if let r = search(s) { return r }
        }
        return nil
    }

    private static func attach(_ wv: WKWebView) {
        guard let device = MTLCreateSystemDefaultDevice() else {
            NSLog("SDNative: kein Metal-Gerät – Canvas-Rendering bleibt aktiv"); return
        }
        guard let r = SDRenderer(device: device) else { return }
        guard let host = wv.superview else { NSLog("SDNative: WebView ohne Superview"); return }
        let mtk = MTKView(frame: wv.frame, device: device)
        // fest an die WebView koppeln (beim Start kann deren Größe noch 0 sein)
        mtk.translatesAutoresizingMaskIntoConstraints = false
        mtk.colorPixelFormat = .bgra8Unorm
        mtk.clearColor = MTLClearColor(red: 0.06, green: 0.06, blue: 0.14, alpha: 1)
        mtk.preferredFramesPerSecond = 60
        mtk.isUserInteractionEnabled = false
        mtk.delegate = r
        host.insertSubview(mtk, belowSubview: wv)
        NSLayoutConstraint.activate([
            mtk.leadingAnchor.constraint(equalTo: wv.leadingAnchor),
            mtk.trailingAnchor.constraint(equalTo: wv.trailingAnchor),
            mtk.topAnchor.constraint(equalTo: wv.topAnchor),
            mtk.bottomAnchor.constraint(equalTo: wv.bottomAnchor)
        ])
        wv.isOpaque = false
        wv.backgroundColor = .clear
        wv.scrollView.backgroundColor = .clear
        wv.configuration.userContentController.add(r, name: "sdRender")
        wv.configuration.userContentController.add(r, name: "sdTex")
        renderer = r
        wv.evaluateJavaScript("window.__sdNativeReady && window.__sdNativeReady()", completionHandler: nil)
        NSLog("SDNative: Metal-Renderer aktiv (\(device.name)), WebView \(wv.frame.size), Host \(type(of: host))")
        // Test-Schalter für den Simulator: sobald das Spiel geladen ist, direkt einen Kampf starten
        if ProcessInfo.processInfo.arguments.contains("-sdTest") { startTestFight(wv, attempt: 0) }
    }
}

extension SDNative {
    fileprivate static func startTestFight(_ wv: WKWebView, attempt: Int) {
        let js = "(typeof startFromSetup === 'function' && typeof claimDaily === 'function') ? (dailyState().claimable && claimDaily(), closeModal(), showSetup({kind:'battle',humans:1}), startFromSetup(SETUPS['battle:1']), 'Kampf läuft, nativ: ' + NativeRender.active()) : 'warte'"
        wv.evaluateJavaScript(js) { r, _ in
            let s = r as? String ?? "warte"
            if s == "warte" {
                if attempt < 300 { DispatchQueue.main.asyncAfter(deadline: .now() + 1) { startTestFight(wv, attempt: attempt + 1) } }
            } else {
                NSLog("SDNative: Testkampf gestartet – \(s)")
            }
        }
    }
}

final class SDRenderer: NSObject, MTKViewDelegate, WKScriptMessageHandler {
    private let device: MTLDevice
    private let queue: MTLCommandQueue
    private let pipeline: MTLRenderPipelineState
    private let sampler: MTLSamplerState
    private var white: MTLTexture?
    private var textures: [Int: MTLTexture] = [:]
    private var cmds: [Double] = []
    private var verts: [Float] = []                 // je Ecke: x, y, r, g, b, a, u, v
    private var batches: [(tex: Int, start: Int)] = []   // Abschnitte mit gleicher Textur (0 = keine)
    private var size = SIMD2<Float>(1024, 768)
    private var dirty = false
    private var received = 0
    private var viewSize = CGSize.zero

    private static let shader = """
    #include <metal_stdlib>
    using namespace metal;
    struct VOut { float4 pos [[position]]; float4 col; float2 uv; };
    vertex VOut sd_vertex(const device float *v [[buffer(0)]], constant float2 &size [[buffer(1)]], uint vid [[vertex_id]]) {
        VOut o;
        float x = v[vid * 8], y = v[vid * 8 + 1];
        o.pos = float4(x / size.x * 2.0 - 1.0, 1.0 - y / size.y * 2.0, 0.0, 1.0);
        o.col = float4(v[vid * 8 + 2], v[vid * 8 + 3], v[vid * 8 + 4], v[vid * 8 + 5]);
        o.uv = float2(v[vid * 8 + 6], v[vid * 8 + 7]);
        return o;
    }
    fragment float4 sd_fragment(VOut i [[stage_in]], texture2d<float> tex [[texture(0)]], sampler smp [[sampler(0)]]) {
        float4 c = tex.sample(smp, i.uv) * i.col;
        return float4(c.rgb * c.a, c.a);
    }
    """

    init?(device: MTLDevice) {
        self.device = device
        guard let q = device.makeCommandQueue() else { return nil }
        self.queue = q
        do {
            let lib = try device.makeLibrary(source: SDRenderer.shader, options: nil)
            let d = MTLRenderPipelineDescriptor()
            d.vertexFunction = lib.makeFunction(name: "sd_vertex")
            d.fragmentFunction = lib.makeFunction(name: "sd_fragment")
            let ca: MTLRenderPipelineColorAttachmentDescriptor = d.colorAttachments[0]
            ca.pixelFormat = .bgra8Unorm
            ca.isBlendingEnabled = true
            ca.rgbBlendOperation = .add
            ca.alphaBlendOperation = .add
            ca.sourceRGBBlendFactor = .one
            ca.sourceAlphaBlendFactor = .one
            ca.destinationRGBBlendFactor = .oneMinusSourceAlpha
            ca.destinationAlphaBlendFactor = .oneMinusSourceAlpha
            self.pipeline = try device.makeRenderPipelineState(descriptor: d)
        } catch {
            NSLog("SDNative: Shader-Fehler \(error)")
            return nil
        }
        let sd = MTLSamplerDescriptor()
        sd.minFilter = .linear; sd.magFilter = .linear; sd.mipFilter = .linear
        sd.sAddressMode = .repeat; sd.tAddressMode = .repeat   // Kacheln (Plattform-Texturen)
        guard let smp = device.makeSamplerState(descriptor: sd) else { return nil }
        self.sampler = smp
        super.init()
        // 1×1 weiß: für Flächen ohne Bild (Farbe × weiß = Farbe)
        let td = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .rgba8Unorm, width: 1, height: 1, mipmapped: false)
        if let t = device.makeTexture(descriptor: td) {
            var px: [UInt8] = [255, 255, 255, 255]
            t.replace(region: MTLRegionMake2D(0, 0, 1, 1), mipmapLevel: 0, withBytes: &px, bytesPerRow: 4)
            white = t
        }
    }

    /// Bild aus JavaScript (data:-URL) als Textur speichern
    private func loadTexture(_ body: Any) {
        guard let d = body as? [String: Any], let id = (d["id"] as? NSNumber)?.intValue, let url = d["data"] as? String,
              let comma = url.firstIndex(of: ","), let data = Data(base64Encoded: String(url[url.index(after: comma)...])) else {
            NSLog("SDNative: Textur-Nachricht unlesbar"); return
        }
        let loader = MTKTextureLoader(device: device)
        do {
            let t = try loader.newTexture(data: data, options: [.SRGB: false, .generateMipmaps: true, .allocateMipmaps: true,
                                                               .textureUsage: NSNumber(value: MTLTextureUsage.shaderRead.rawValue)])
            textures[id] = t
            NSLog("SDNative: Textur \(id) geladen (\(t.width)×\(t.height))")
        } catch {
            NSLog("SDNative: Textur \(id) fehlerhaft: \(error)")
        }
    }

    // MARK: Nachrichten aus JavaScript
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        if message.name == "sdTex" { loadTexture(message.body); return }
        if let a = message.body as? [Double] {
            cmds = a; dirty = true
        } else if let a = message.body as? [NSNumber] {
            cmds = a.map { $0.doubleValue }; dirty = true
        } else {
            NSLog("SDNative: unerwartetes Nachrichtenformat \(type(of: message.body))")
        }
        received += 1
        if received == 1, let wv = message.webView {
            // Geräteleistung melden: SuperLAN (bis 32 Spieler) nur auf starken iPads hosten
            let p = ProcessInfo.processInfo
            let memGB = Double(p.physicalMemory) / 1_073_741_824
            var sys = utsname(); uname(&sys)
            let model = withUnsafePointer(to: &sys.machine) { $0.withMemoryRebound(to: CChar.self, capacity: 1) { String(cString: $0) } }
            let js = String(format: "window.__sdDeviceInfo && window.__sdDeviceInfo({cores:%d, memGB:%.1f, model:'%@'})", p.activeProcessorCount, memGB, model)
            wv.evaluateJavaScript(js, completionHandler: nil)
            NSLog("SDNative: Gerät \(model), \(p.activeProcessorCount) Kerne, \(String(format: "%.1f", memGB)) GB")
        }
        if received == 1 || received % 600 == 0 { NSLog("SDNative: Bild \(received), \(cmds.count) Zahlen, \(verts.count / 8) Ecken zuletzt, \(textures.count) Texturen, Ansicht \(viewSize)") }
    }

    // MARK: Zeichnen
    func mtkView(_ view: MTKView, drawableSizeWillChange size: CGSize) {}

    func draw(in view: MTKView) {
        viewSize = view.bounds.size
        if dirty { build(); dirty = false }
        guard let pass = view.currentRenderPassDescriptor,
              let drawable = view.currentDrawable,
              let cb = queue.makeCommandBuffer(),
              let enc = cb.makeRenderCommandEncoder(descriptor: pass) else { return }
        if !verts.isEmpty, let white = white {
            enc.setRenderPipelineState(pipeline)
            let len = verts.count * MemoryLayout<Float>.stride
            if let buf = device.makeBuffer(bytes: verts, length: len, options: .storageModeShared) {
                enc.setVertexBuffer(buf, offset: 0, index: 0)
                var sz = size
                enc.setVertexBytes(&sz, length: MemoryLayout<SIMD2<Float>>.stride, index: 1)
                enc.setFragmentSamplerState(sampler, index: 0)
                let total = verts.count / 8
                for (k, b) in batches.enumerated() {
                    let end = k + 1 < batches.count ? batches[k + 1].start : total
                    if end <= b.start { continue }
                    let tex: MTLTexture
                    if b.tex == 0 { tex = white } else if let t = textures[b.tex] { tex = t } else { continue }   // Bild noch nicht da: auslassen
                    enc.setFragmentTexture(tex, index: 0)
                    enc.drawPrimitives(type: .triangle, vertexStart: b.start, vertexCount: end - b.start)
                }
            }
        }
        enc.endEncoding()
        cb.present(drawable)
        cb.commit()
    }

    // MARK: Befehle → Dreiecke
    private func build() {
        verts.removeAll(keepingCapacity: true)
        batches.removeAll(keepingCapacity: true)
        curTex = -1
        let a = cmds
        let n = a.count
        var i = 0
        while i < n {
            switch Int(a[i]) {
            case 0:
                guard i + 2 < n else { return }
                size = SIMD2<Float>(Float(max(1, a[i + 1])), Float(max(1, a[i + 2])))
                i += 3
            case 1:
                guard i + 2 < n else { return }
                let col = color(a[i + 1])
                let k = Int(a[i + 2])
                guard k >= 0, i + 3 + k * 2 <= n else { return }
                var p: [SIMD2<Float>] = []
                p.reserveCapacity(k)
                for j in 0..<k { p.append(SIMD2<Float>(Float(a[i + 3 + j * 2]), Float(a[i + 4 + j * 2]))) }
                fill(p, col)
                i += 3 + k * 2
            case 2:
                guard i + 5 < n else { return }
                let col = color(a[i + 1])
                let w = Float(a[i + 2])
                let closed = a[i + 3] != 0
                let round = a[i + 4] != 0
                let k = Int(a[i + 5])
                guard k >= 0, i + 6 + k * 2 <= n else { return }
                var p: [SIMD2<Float>] = []
                p.reserveCapacity(k)
                for j in 0..<k { p.append(SIMD2<Float>(Float(a[i + 6 + j * 2]), Float(a[i + 7 + j * 2]))) }
                stroke(p, w, closed, round, col)
                i += 6 + k * 2
            case 3:
                guard i + 4 < n else { return }
                circle(SIMD2<Float>(Float(a[i + 2]), Float(a[i + 3])), Float(a[i + 4]), color(a[i + 1]))
                i += 5
            case 5:
                guard i + 10 < n else { return }
                let c1 = color(a[i + 1]), c2 = color(a[i + 2])
                let p0 = SIMD2<Float>(Float(a[i + 3]), Float(a[i + 4])), p1 = SIMD2<Float>(Float(a[i + 5]), Float(a[i + 6]))
                let p2 = SIMD2<Float>(Float(a[i + 7]), Float(a[i + 8])), p3 = SIMD2<Float>(Float(a[i + 9]), Float(a[i + 10]))
                vtx(p0, c1); vtx(p1, c1); vtx(p2, c2)
                vtx(p0, c1); vtx(p2, c2); vtx(p3, c2)
                i += 11
            case 6:
                guard i + 18 < n else { return }
                let id = Int(a[i + 1]), al = Float(max(0, min(1, a[i + 2])))
                let col = SIMD4<Float>(1, 1, 1, al)
                var q: [(SIMD2<Float>, SIMD2<Float>)] = []
                for k in 0..<4 {
                    let o = i + 3 + k * 4
                    q.append((SIMD2<Float>(Float(a[o]), Float(a[o + 1])), SIMD2<Float>(Float(a[o + 2]), Float(a[o + 3]))))
                }
                if id > 0 && al > 0 {
                    setTex(id)
                    for k in [0, 1, 2, 0, 2, 3] { vtxUV(q[k].0, col, q[k].1) }
                }
                i += 19
            default:
                return   // unbekannter Befehl: Rest dieses Bildes ignorieren
            }
        }
    }

    private func color(_ v: Double) -> SIMD4<Float> {
        let u = UInt32(max(0, min(4294967295, v.rounded())))
        return SIMD4<Float>(Float((u >> 24) & 255) / 255, Float((u >> 16) & 255) / 255,
                            Float((u >> 8) & 255) / 255, Float(u & 255) / 255)
    }

    private var curTex = -1
    @inline(__always) private func setTex(_ id: Int) {
        if id != curTex { batches.append((tex: id, start: verts.count / 8)); curTex = id }
    }
    @inline(__always) private func vtx(_ p: SIMD2<Float>, _ c: SIMD4<Float>) {
        if curTex != 0 { setTex(0) }
        verts.append(p.x); verts.append(p.y)
        verts.append(c.x); verts.append(c.y); verts.append(c.z); verts.append(c.w)
        verts.append(0); verts.append(0)
    }
    @inline(__always) private func vtxUV(_ p: SIMD2<Float>, _ c: SIMD4<Float>, _ uv: SIMD2<Float>) {
        verts.append(p.x); verts.append(p.y)
        verts.append(c.x); verts.append(c.y); verts.append(c.z); verts.append(c.w)
        verts.append(uv.x); verts.append(uv.y)
    }

    @inline(__always) private func tri(_ a: SIMD2<Float>, _ b: SIMD2<Float>, _ c: SIMD2<Float>, _ col: SIMD4<Float>) {
        vtx(a, col); vtx(b, col); vtx(c, col)
    }

    @inline(__always) private func cross(_ o: SIMD2<Float>, _ a: SIMD2<Float>, _ b: SIMD2<Float>) -> Float {
        (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
    }

    private func circle(_ c: SIMD2<Float>, _ r: Float, _ col: SIMD4<Float>) {
        if r <= 0 || col.w <= 0 { return }
        let seg = max(10, min(48, Int(r * 0.9)))
        var prev = SIMD2<Float>(c.x + r, c.y)
        for s in 1...seg {
            let ang = Float(s) / Float(seg) * 2 * Float.pi
            let p = SIMD2<Float>(c.x + cos(ang) * r, c.y + sin(ang) * r)
            tri(c, prev, p, col)
            prev = p
        }
    }

    /// Polygon füllen: konvex → Fächer, sonst Ear-Clipping.
    private func fill(_ pts: [SIMD2<Float>], _ col: SIMD4<Float>) {
        if col.w <= 0 { return }
        var p = pts
        if p.count > 3, let f = p.first, let l = p.last, simd_distance(f, l) < 0.01 { p.removeLast() }
        let n = p.count
        if n < 3 { return }
        var area: Float = 0
        for i in 0..<n { let a = p[i], b = p[(i + 1) % n]; area += a.x * b.y - b.x * a.y }
        if abs(area) < 1e-4 { return }
        let sign: Float = area > 0 ? 1 : -1
        var convex = true
        for i in 0..<n where cross(p[i], p[(i + 1) % n], p[(i + 2) % n]) * sign < -1e-3 { convex = false; break }
        if convex {
            for i in 1..<(n - 1) { tri(p[0], p[i], p[i + 1], col) }
            return
        }
        var idx = Array(0..<n)
        var guardCount = 0
        while idx.count > 3 && guardCount < n * n {
            guardCount += 1
            var clipped = false
            let m = idx.count
            for k in 0..<m {
                let i0 = idx[(k + m - 1) % m], i1 = idx[k], i2 = idx[(k + 1) % m]
                let a = p[i0], b = p[i1], c = p[i2]
                let cr = cross(a, b, c) * sign
                if abs(cr) <= 1e-6 { idx.remove(at: k); clipped = true; break }   // kollinear
                if cr < 0 { continue }                                              // spitzer Innenwinkel fehlt
                var inside = false
                for j in idx where j != i0 && j != i1 && j != i2 {
                    let q = p[j]
                    if cross(a, b, q) * sign >= 0 && cross(b, c, q) * sign >= 0 && cross(c, a, q) * sign >= 0 { inside = true; break }
                }
                if inside { continue }
                tri(a, b, c, col)
                idx.remove(at: k)
                clipped = true
                break
            }
            if !clipped { break }
        }
        if idx.count >= 3 {
            for k in 1..<(idx.count - 1) { tri(p[idx[0]], p[idx[k]], p[idx[k + 1]], col) }
        }
    }

    /// Linienzug als Vierecke, Gelenke/Enden als Kreise geschlossen.
    private func stroke(_ pts: [SIMD2<Float>], _ w: Float, _ closed: Bool, _ round: Bool, _ col: SIMD4<Float>) {
        if col.w <= 0 { return }
        var p = pts
        if closed, let f = p.first { p.append(f) }
        if p.count < 2 { return }
        let h = max(w, 0.6) / 2
        for i in 0..<(p.count - 1) {
            let a = p[i], b = p[i + 1], d = b - a
            let len = simd_length(d)
            if len < 1e-4 { continue }
            let nrm = SIMD2<Float>(-d.y / len, d.x / len) * h
            tri(a + nrm, b + nrm, b - nrm, col)
            tri(a + nrm, b - nrm, a - nrm, col)
        }
        if w > 2.2 {
            if round {
                let e = closed ? p.count - 1 : p.count
                for i in 0..<e { circle(p[i], h, col) }
            } else if p.count > 2 {
                for i in 1..<(p.count - 1) { circle(p[i], h, col) }
            }
        }
    }
}
