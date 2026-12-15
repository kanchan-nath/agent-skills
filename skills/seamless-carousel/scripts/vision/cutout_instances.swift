// Apple Vision "lift subject": writes every foreground instance it finds as its own full-size RGBA PNG
// (<prefix>-1.png, <prefix>-2.png, ...), so a stray hand or a second object can be dropped from a cut-out.
// Usage: cutout_instances <in.jpg|png|heic> <out-prefix>      (macOS 14+, runs on this Mac, free)
import AppKit
import CoreImage
import Vision

let args = CommandLine.arguments
guard args.count >= 3 else {
    FileHandle.standardError.write("usage: cutout_instances <photo> <out-prefix>\n".data(using: .utf8)!); exit(2)
}
guard let ci = CIImage(contentsOf: URL(fileURLWithPath: args[1]), options: [.applyOrientationProperty: true]) else {
    FileHandle.standardError.write("cannot read \(args[1])\n".data(using: .utf8)!); exit(1)
}
let handler = VNImageRequestHandler(ciImage: ci)
let req = VNGenerateForegroundInstanceMaskRequest()
try handler.perform([req])
guard let obs = req.results?.first, !obs.allInstances.isEmpty else {
    FileHandle.standardError.write("no subject found\n".data(using: .utf8)!); exit(3)
}
let ctx = CIContext(); let cs = CGColorSpace(name: CGColorSpace.sRGB)!
for inst in obs.allInstances {
    let buf = try obs.generateMaskedImage(ofInstances: IndexSet(integer: inst), from: handler, croppedToInstancesExtent: false)
    let out = URL(fileURLWithPath: "\(args[2])-\(inst).png")
    try ctx.writePNGRepresentation(of: CIImage(cvPixelBuffer: buf), to: out, format: .RGBA8, colorSpace: cs)
    print(out.path)
}
