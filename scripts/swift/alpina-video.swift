// ALPINA-VIDEO — maakt van de staande gsm-reeks (192 WebP-beelden) één H.264-video die vanzelf ronddraait (gsm).
// Boven- en onderrand vloeien over in het donker (#0d0d11), zoals de hero ze op het canvas tekende.
// Gebruik: swift scripts/swift/alpina-video.swift <map met 000.webp…191.webp> <uitvoer.mp4> [beelden per seconde]
import AVFoundation
import CoreGraphics
import ImageIO

let a = CommandLine.arguments
let map = a[1], uit = URL(fileURLWithPath: a[2]), fps = Int32(a.count > 3 ? a[3] : "30")!
try? FileManager.default.removeItem(at: uit)
func laad(_ i: Int) -> CGImage {
  let pad = "\(map)/\(String(format: "%03d", i)).webp"
  let bron = CGImageSourceCreateWithURL(URL(fileURLWithPath: pad) as CFURL, nil)!
  return CGImageSourceCreateImageAtIndex(bron, 0, nil)!
}
let eerste = laad(0)
let w = eerste.width, h = eerste.height
let schrijver = try! AVAssetWriter(outputURL: uit, fileType: .mp4)
schrijver.shouldOptimizeForNetworkUse = true
let instellingen: [String: Any] = [
  AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: w, AVVideoHeightKey: h,
  AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 4_500_000, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
                                    AVVideoMaxKeyFrameIntervalKey: 30, AVVideoAllowFrameReorderingKey: false],
]
let invoer = AVAssetWriterInput(mediaType: .video, outputSettings: instellingen)
invoer.expectsMediaDataInRealTime = false
let adapter = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: invoer, sourcePixelBufferAttributes: [
  kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: w, kCVPixelBufferHeightKey as String: h])
schrijver.add(invoer)
schrijver.startWriting()
schrijver.startSession(atSourceTime: .zero)
let kleur = CGColorSpaceCreateDeviceRGB()
let donker = CGColor(red: 13/255, green: 13/255, blue: 17/255, alpha: 1)
let leeg = CGColor(red: 13/255, green: 13/255, blue: 17/255, alpha: 0)
let verloop = CGGradient(colorsSpace: kleur, colors: [donker, leeg] as CFArray, locations: [0, 1])!
for i in 0..<192 {
  while !invoer.isReadyForMoreMediaData { usleep(2000) }
  var pb: CVPixelBuffer?
  CVPixelBufferPoolCreatePixelBuffer(nil, adapter.pixelBufferPool!, &pb)
  CVPixelBufferLockBaseAddress(pb!, [])
  let c = CGContext(data: CVPixelBufferGetBaseAddress(pb!), width: w, height: h, bitsPerComponent: 8,
                    bytesPerRow: CVPixelBufferGetBytesPerRow(pb!), space: kleur,
                    bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
  c.setFillColor(donker); c.fill(CGRect(x: 0, y: 0, width: w, height: h))
  c.draw(laad(i), in: CGRect(x: 0, y: 0, width: w, height: h))
  // CoreGraphics: y = 0 is onderaan. Boven: 8 % van donker naar doorzichtig; onder: 10 %
  let H = CGFloat(h)
  c.drawLinearGradient(verloop, start: CGPoint(x: 0, y: H), end: CGPoint(x: 0, y: H * 0.92), options: [])
  c.drawLinearGradient(verloop, start: CGPoint(x: 0, y: 0), end: CGPoint(x: 0, y: H * 0.10), options: [])
  CVPixelBufferUnlockBaseAddress(pb!, [])
  adapter.append(pb!, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: fps))
  if i == 0 {
    // Affiche (eerste beeld, met dezelfde randen) voor wie geen video afspeelt
    let beeld = c.makeImage()!
    let d = CGImageDestinationCreateWithURL(URL(fileURLWithPath: a[2].replacingOccurrences(of: ".mp4", with: "-affiche.jpg")) as CFURL, "public.jpeg" as CFString, 1, nil)!
    CGImageDestinationAddImage(d, beeld, [kCGImageDestinationLossyCompressionQuality: 0.82] as CFDictionary)
    CGImageDestinationFinalize(d)
  }
}
invoer.markAsFinished()
let klaar = DispatchSemaphore(value: 0)
schrijver.finishWriting { klaar.signal() }
klaar.wait()
print("klaar", schrijver.status == .completed ? "ok" : String(describing: schrijver.error))
