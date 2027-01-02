import ExpoModulesCore
import ImageIO
import PDFKit
import Vision

/// Тут лише те, чого не вміє JavaScript: відкрити захищений PDF і розпізнати літери на картинці.
/// Розбір звичайного PDF, дат і міст живе в застосунку й має тести. Мережі немає: усе робить сама система.
public class YiduReaderModule: Module {
  public func definition() -> ModuleDefinition {
    Name("YiduReader")

    /// Готові рядки з PDF разом із місцем на аркуші. Порожньо, якщо на сторінках самі картинки.
    AsyncFunction("text") { (url: URL) throws -> [[String: Any]] in
      return try openPages(url).enumerated().flatMap { index, page in writtenLines(page, index) }
    }

    /// Рядки з картинки або з намальованих сторінок PDF. `languages` порожній: мову визначає система.
    AsyncFunction("recognize") { (url: URL, languages: [String]) throws -> [[String: Any]] in
      if let image = openImage(url) {
        return try seenLines(image, languages, 0)
      }
      return try openPages(url).enumerated().flatMap { index, page -> [[String: Any]] in
        // Розмір із запасом для дрібного тексту на А4.
        guard let image = page.thumbnail(of: CGSize(width: 2000, height: 2800), for: .mediaBox).cgImage else { return [] }
        return try seenLines(image, languages, index)
      }
    }
  }
}

/// Квиток має одну-дві сторінки, далі йдуть правила перевезення.
private let pagesLimit = 4

private func openPages(_ url: URL) throws -> [PDFPage] {
  guard let document = PDFDocument(url: url) else {
    throw Exception(name: "Unreadable", description: "Це не PDF і не зображення", code: "ERR_UNREADABLE")
  }
  // Захист лише від змін система знімає сама. Тут потрібен пароль, якого ми не питаємо.
  if document.isLocked {
    throw Exception(name: "Locked", description: "PDF відкривається лише з паролем", code: "ERR_LOCKED")
  }
  return (0..<min(document.pageCount, pagesLimit)).compactMap { document.page(at: $0) }
}

/// Поверненої на бік сторінки не чіпаємо: її рядки стоять сторч, і надійніше розпізнати картинку.
private func writtenLines(_ page: PDFPage, _ index: Int) -> [[String: Any]] {
  let area = page.bounds(for: .mediaBox)
  guard page.rotation == 0, let all = page.selection(for: area) else { return [] }
  return all.selectionsByLine().compactMap { line -> [String: Any]? in
    guard let text = line.string, !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return nil }
    let box = line.bounds(for: page)
    return found(text, CGRect(x: box.minX - area.minX, y: area.maxY - box.maxY, width: box.width, height: box.height), index)
  }
}

private func seenLines(_ image: CGImage, _ languages: [String], _ index: Int) throws -> [[String: Any]] {
  let request = VNRecognizeTextRequest()
  request.recognitionLevel = .accurate
  request.usesLanguageCorrection = true
  // Через одну мову, якої ця версія iOS не знає, Vision відмовляє на весь запит, тому лишаємо тільки відомі.
  let known = try request.supportedRecognitionLanguages()
  let wanted = languages.filter { known.contains($0) }
  if wanted.isEmpty {
    request.automaticallyDetectsLanguage = true
  } else {
    request.recognitionLanguages = wanted
  }
  try VNImageRequestHandler(cgImage: image, options: [:]).perform([request])

  let width = CGFloat(image.width)
  let height = CGFloat(image.height)
  return (request.results ?? []).compactMap { line -> [String: Any]? in
    guard let text = line.topCandidates(1).first?.string else { return nil }
    // Vision рахує від лівого нижнього кута, у частках від 0 до 1.
    let box = line.boundingBox
    return found(
      text, CGRect(x: box.minX * width, y: (1 - box.maxY) * height, width: box.width * width, height: box.height * height), index)
  }
}

private func found(_ text: String, _ box: CGRect, _ index: Int) -> [String: Any] {
  return [
    "text": text,
    "x": Double(box.minX),
    "y": Double(box.minY),
    "width": Double(box.width),
    "height": Double(box.height),
    "page": index
  ]
}

/// Картинка вже повернена як слід і не більша, ніж треба для дрібного тексту. Довгий знімок вузьким не робимо.
private func openImage(_ url: URL) -> CGImage? {
  guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
    let about = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any],
    let width = about[kCGImagePropertyPixelWidth] as? Int,
    let height = about[kCGImagePropertyPixelHeight] as? Int,
    width > 0, height > 0
  else { return nil }
  let long = Double(max(width, height))
  let short = Double(min(width, height))
  let side = min(long, min(long * 2400 / short, 10_000))
  let options: [CFString: Any] = [
    kCGImageSourceCreateThumbnailFromImageAlways: true,
    kCGImageSourceCreateThumbnailWithTransform: true,
    kCGImageSourceThumbnailMaxPixelSize: Int(side)
  ]
  return CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary)
}
