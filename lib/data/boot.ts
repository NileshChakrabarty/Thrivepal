// Inline <head> scripts. Plain strings in a plain module: lib/data/settings.ts is a client module, so the
// server layout can't read its exports (it would inline a stub that throws).

/** Apply theme + discreet before paint (key must match lib/data/settings.ts). */
export const SETTINGS_BOOT_SCRIPT = `try{var s=JSON.parse(localStorage.getItem('tp-settings')||'{}');var e=document.documentElement;e.dataset.theme=s.theme||'day';e.dataset.discreet=s.discreet?'on':'off';}catch(_){}`;

/** The opening animation plays once per visit, and not for automated browsers unless ?splash is set. */
export const SPLASH_BOOT_SCRIPT = `try{var d=document.documentElement;if(sessionStorage.getItem('tp-splash')||(navigator.webdriver&&location.search.indexOf('splash')<0)){d.dataset.splash='off'}else{sessionStorage.setItem('tp-splash','1')}}catch(_){}`;
