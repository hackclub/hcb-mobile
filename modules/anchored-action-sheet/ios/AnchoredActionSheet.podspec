Pod::Spec.new do |s|
  s.name           = 'AnchoredActionSheet'
  s.version        = '1.0.0'
  s.summary        = 'Native iOS action sheets anchored to the view that opens them'
  s.description    = 'Native iOS action sheets anchored to the view that opens them'
  s.license        = 'MIT'
  s.author         = 'Hack Club'
  s.homepage       = 'https://github.com/hackclub/hcb-mobile'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
