Pod::Spec.new do |s|
  s.name = 'YiduWake'
  s.version = '1.0.0'
  s.summary = 'Запускає JavaScript, коли iPhone розбудив Їду біля кордону без жодного екрана.'
  s.author = 'Yidu'
  s.homepage = 'https://docs.expo.dev/modules/'
  s.license = { :type => 'MIT' }
  s.source = { :git => '' }
  s.platforms = { :ios => '16.4' }
  s.swift_version = '5.9'
  s.static_framework = true
  s.source_files = '**/*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }

  # Expo дає фабрику React Native, React-RCTAppDelegate її метод.
  s.dependency 'Expo'
  s.dependency 'React-RCTAppDelegate'
  install_modules_dependencies(s)
end
