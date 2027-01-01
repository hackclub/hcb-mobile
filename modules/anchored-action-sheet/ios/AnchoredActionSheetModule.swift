import ExpoModulesCore
import UIKit

struct ActionSheetOptions: Record {
  @Field var options: [String] = []
  @Field var title: String?
  @Field var message: String?
  @Field var cancelButtonIndex: Int?
  @Field var destructiveButtonIndices: [Int] = []
  @Field var userInterfaceStyle: String?
  @Field var anchor: Int?
}

public final class AnchoredActionSheetModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AnchoredActionSheet")

    AsyncFunction("show") { (options: ActionSheetOptions, promise: Promise) in
      guard let presenter = self.appContext?.utilities?.currentViewController() else {
        promise.reject("ERR_NO_VIEW_CONTROLLER", "There is no screen to present the action sheet on")
        return
      }

      let sheet = UIAlertController(
        title: options.title,
        message: options.message,
        preferredStyle: .actionSheet
      )

      var settled = false
      for (index, label) in options.options.enumerated() {
        let style: UIAlertAction.Style
        if options.destructiveButtonIndices.contains(index) {
          style = .destructive
        } else if index == options.cancelButtonIndex {
          style = .cancel
        } else {
          style = .default
        }
        sheet.addAction(
          UIAlertAction(title: label, style: style) { _ in
            guard !settled else { return }
            settled = true
            promise.resolve(index)
          }
        )
      }

      switch options.userInterfaceStyle {
      case "dark": sheet.overrideUserInterfaceStyle = .dark
      case "light": sheet.overrideUserInterfaceStyle = .light
      default: break
      }

      if let source = self.visibleAnchor(options.anchor) {
        sheet.popoverPresentationController?.sourceView = source
        sheet.popoverPresentationController?.sourceRect = source.bounds
      } else if UIDevice.current.userInterfaceIdiom == .pad {
        let bounds = presenter.view.bounds
        sheet.popoverPresentationController?.sourceView = presenter.view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: bounds.midX, y: bounds.midY, width: 0, height: 0)
        sheet.popoverPresentationController?.permittedArrowDirections = []
      }

      presenter.present(sheet, animated: true)
    }
    .runOnQueue(.main)
  }

  private func visibleAnchor(_ tag: Int?) -> UIView? {
    guard
      let tag,
      let view = appContext?.findView(withTag: tag, ofType: UIView.self),
      let window = view.window,
      window.bounds.intersects(view.convert(view.bounds, to: window))
    else {
      return nil
    }
    return view
  }
}
