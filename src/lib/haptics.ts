// A light tap of feedback on tab changes and toggles.
// Android: the Vibration API. iPhone (iOS 18 and later): Safari plays the system haptic
// when a native switch control is toggled, so a hidden switch is clicked instead.
let iosSwitch: HTMLLabelElement | null = null

export function haptic() {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') { navigator.vibrate(8); return }
    if (typeof document === 'undefined' || !/iPhone|iPad/.test(navigator.userAgent)) return
    if (!iosSwitch) {
      iosSwitch = document.createElement('label')
      iosSwitch.setAttribute('aria-hidden', 'true')
      iosSwitch.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden'
      const input = document.createElement('input')
      input.type = 'checkbox'
      input.setAttribute('switch', '')
      input.tabIndex = -1
      iosSwitch.appendChild(input)
      document.body.appendChild(iosSwitch)
    }
    iosSwitch.click()
  } catch { /* Feedback is optional. */ }
}
