// WAGEN MASKER — bepaalt per frame wat echt wagen is (macOS Vision, "onderwerp uitlichten") en bewaart dat als
// grijswaardenmasker (wit = wagen). Het frame wordt eerst op een lichtgrijze studio-achtergrond gelegd, zodat grijze
// restjes van een eerdere uitsnijding in de achtergrond opgaan en niet als wagen tellen.
// Gebruik: swift scripts/wagen-masker.swift <map met NNN.webp/png> <uitmap>  (aangeroepen door draairenders-importeren.mjs)
import Foundation; import Vision; import CoreImage; import ImageIO; import UniformTypeIdentifiers
let a = CommandLine.arguments
let fm = FileManager.default
let ctx = CIContext()
let bestanden = try! fm.contentsOfDirectory(atPath: a[1]).filter { $0.range(of: #"\d{3}\.(webp|png)$"#, options: .regularExpression) != nil }.sorted()
for f in bestanden {
  let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: a[1] + "/" + f) as CFURL, nil)!
  let im = CGImageSourceCreateImageAtIndex(src, 0, nil)!
  let w = im.width, h = im.height
  let c = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  c.setFillColor(CGColor(red: 0.80, green: 0.80, blue: 0.80, alpha: 1)); c.fill(CGRect(x: 0, y: 0, width: w, height: h))
  c.draw(im, in: CGRect(x: 0, y: 0, width: w, height: h))
  let req = VNGenerateForegroundInstanceMaskRequest()
  let handler = VNImageRequestHandler(cgImage: c.makeImage()!)
  try! handler.perform([req])
  let naam = a[2] + "/" + (f as NSString).deletingPathExtension + ".png"
  guard let r = req.results?.first else { print("geen wagen gevonden in", f); continue }
  let pb = try! r.generateScaledMaskForImage(forInstances: r.allInstances, from: handler)
  let ci = CIImage(cvPixelBuffer: pb)
  let cg = ctx.createCGImage(ci, from: ci.extent, format: .L8, colorSpace: CGColorSpace(name: CGColorSpace.linearGray)!)!
  let d = CGImageDestinationCreateWithURL(URL(fileURLWithPath: naam) as CFURL, UTType.png.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(d, cg, nil); CGImageDestinationFinalize(d)
}
print("maskers", bestanden.count)
