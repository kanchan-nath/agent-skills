// Soft person matte from Apple Vision's person segmentation (quality: accurate), written as an 8-bit
// grayscale PNG the same size as the photo. Better hair edges than the general foreground mask.
// Usage: person_matte <in.jpg|png|heic> <out-matte.png>      (macOS 12+, runs on this Mac, free)
import AppKit
import CoreImage
import Vision

let a = CommandLine.arguments
guard a.count >= 3 else {
    FileHandle.standardError.write("usage: person_matte <photo> <out-matte.png>\n".data(using: .utf8)!); exit(2)
}
guard let ci = CIImage(contentsOf: URL(fileURLWithPath: a[1]), options: [.applyOrientationProperty: true]) else {
    FileHandle.standardError.write("cannot read \(a[1])\n".data(using: .utf8)!); exit(1)
}
let req = VNGeneratePersonSegmentationRequest()
req.qualityLevel = .accurate
req.outputPixelFormat = kCVPixelFormatType_OneComponent8
try VNImageRequestHandler(ciImage: ci).perform([req])
guard let buf = req.results?.first?.pixelBuffer else {
    FileHandle.standardError.write("no person found\n".data(using: .utf8)!); exit(3)
}
var m = CIImage(cvPixelBuffer: buf)
m = m.transformed(by: CGAffineTransform(scaleX: ci.extent.width / m.extent.width, y: ci.extent.height / m.extent.height))
let ctx = CIContext()
try ctx.writePNGRepresentation(of: m.cropped(to: ci.extent), to: URL(fileURLWithPath: a[2]), format: .L8,
                               colorSpace: CGColorSpace(name: CGColorSpace.linearGray)!)
print(a[2], Int(ci.extent.width), Int(ci.extent.height), "mask", CVPixelBufferGetWidth(buf), CVPixelBufferGetHeight(buf))
