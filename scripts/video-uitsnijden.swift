// VIDEO UITSNIJDEN — haalt elk frame uit een draaivideo en maakt de achtergrond transparant (macOS Vision,
// "onderwerp uitlichten"). Gebruik: swift scripts/video-uitsnijden.swift <video.mp4> <uitmap>  (aangeroepen door
// scripts/draairenders-importeren.mjs). Vereist macOS 14 of nieuwer.
import AVFoundation; import Vision; import CoreImage; import ImageIO; import UniformTypeIdentifiers
let a = CommandLine.arguments
let asset = AVURLAsset(url: URL(fileURLWithPath: a[1]))
let tr = asset.tracks(withMediaType: .video)[0]
let lezer = try! AVAssetReader(asset: asset)
let uit = AVAssetReaderTrackOutput(track: tr, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
lezer.add(uit); lezer.startReading()
let ctx = CIContext()
var i = 0
while let sb = uit.copyNextSampleBuffer(), let pb = CMSampleBufferGetImageBuffer(sb) {
  let req = VNGenerateForegroundInstanceMaskRequest()
  let h = VNImageRequestHandler(cvPixelBuffer: pb)
  try! h.perform([req])
  guard let r = req.results?.first else { print("geen voorgrond", i); i += 1; continue }
  let masker = try! r.generateMaskedImage(ofInstances: r.allInstances, from: h, croppedToInstancesExtent: false)
  let ci = CIImage(cvPixelBuffer: masker)
  let cg = ctx.createCGImage(ci, from: ci.extent, format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)!
  let url = URL(fileURLWithPath: String(format: "%@/%03d.png", a[2], i))
  let d = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(d, cg, nil); CGImageDestinationFinalize(d)
  i += 1
}
print("frames", i)
