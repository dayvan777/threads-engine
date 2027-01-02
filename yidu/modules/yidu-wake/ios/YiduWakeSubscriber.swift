import Expo
import React
import UIKit

/// Біля кордону iPhone сам піднімає вивантажену Їду, у тлі й без жодного екрана. Expo 58 запускає JavaScript лише
/// тоді, коли екран з'явився (`ExpoAppSceneDelegate`), тож завдання геозон чекало б, доки людина відкриє застосунок.
/// Тут React Native стартує раніше, без вікна.
///
/// Двічі він не стартує: екран потім бере той самий `rootViewFactory`, а той, маючи запущене, нічого не робить
/// (`createReactHostIfNeeded` у `RCTRootViewFactory.mm`).
///
/// Вимкнути: у package.json додати `"expo": { "autolinking": { "exclude": ["yidu-wake"] } }`.
/// Прибрати зовсім, коли це робитиме сам Expo: https://github.com/expo/expo/issues/52878
public final class YiduWakeSubscriber: ExpoAppDelegateSubscriber {
  private var awake = UIBackgroundTaskIdentifier.invalid

  public func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    // Із цим ключем iOS запускає застосунок сама, через місце. За місцем у тлі в Їду стежать лише геозони.
    if launchOptions?[.location] != nil && application.applicationState == .background {
      stayAwake(application)
      // Спершу хай запуск завершиться: якщо екран усе ж буде, React Native запустить він.
      DispatchQueue.main.async { self.startReactNative(application) }
    }
    return false
  }

  private func startReactNative(_ application: UIApplication) {
    guard application.connectedScenes.isEmpty,
      let factory = (application.delegate as? ExpoReactNativeFactoryProvider)?.reactNativeFactory,
      factory.rootViewFactory.responds(to: #selector(HostStarter.startHost(_:bundle:devMenu:)))
    else {
      return
    }
    unsafeBitCast(factory.rootViewFactory, to: HostStarter.self).startHost(
      nil,
      bundle: factory.bundleConfiguration,
      devMenu: factory.devMenuConfiguration ?? RCTDevMenuConfiguration.default()
    )
  }

  /// Після такого запуску iOS дає секунд десять, а треба ще дізнатися місце й записати поїздку. Просимо трохи більше.
  private func stayAwake(_ application: UIApplication) {
    awake = application.beginBackgroundTask(withName: "yidu-wake") { self.letSleep() }
    DispatchQueue.main.asyncAfter(deadline: .now() + 20) { self.letSleep() }
  }

  private func letSleep() {
    guard awake != .invalid else {
      return
    }
    UIApplication.shared.endBackgroundTask(awake)
    awake = .invalid
  }
}

/// Відкритий метод `RCTRootViewFactory.h`, названий за селектором: якщо в новій версії його не стане,
/// збірка не зламається, а модуль просто промовчить. Про таку зміну скаже `src/lib/wake.test.ts`.
@objc private protocol HostStarter {
  @objc(initializeReactHostWithLaunchOptions:bundleConfiguration:devMenuConfiguration:)
  func startHost(_ launchOptions: NSDictionary?, bundle: RCTBundleConfiguration, devMenu: RCTDevMenuConfiguration)
}
