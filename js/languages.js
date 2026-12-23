// Add <style> that hides elements of languges other than the one selected (in the URL) and add buttons that let the user change languages
// Use in a <script> tag with an attribute: data-page-languages="en,lv"

/* <style> insertion based on https://stackoverflow.com/a/524721/10630826 */
let head = document.head || document.getElementsByTagName('head')[0]
let style = document.createElement('style')
head.appendChild(style)
style.type = 'text/css'
style.id = "language-hider"

let languageColors = {
  "lv": [new Color(100, 0, 0), colors.white],
  "tok": [new Color(230, 220, 20), new Color(10, 30, 180)],
  "unlws": [new Color(6, 54, 99), new Color(106, 168, 79)],
}
let languageNamesAlt = {
  "en": "English",
  "lv": "Latvian",
  "tok": "toki pona",
  "unlws": "Unker nonlinear writing system",
}

let languagesString = document.currentScript.getAttribute("data-page-languages")
if (languagesString == null) {
  var languages = []
} else {
  var languages = languagesString.split(',')
}

let languageHeader = document.getElementById("main-header")
if (languageHeader && languages.length > 1) {// Add the language selection
  // Make sure the leaf particles are available
  insertSVG("/img/monstera.svg")
  
  let languageDiv = document.createElement('div')
  languageDiv.className = "language-select"
  languageHeader.appendChild(languageDiv)
  
  for (let l = 0; l < languages.length; l++) {
    const lang = languages[l];
    let btn = document.createElement('button')
    btn.innerText = lang.toUpperCase()
    btn.className = "basic-btn language-btn"
    btn.setAttribute("aria-label", languageNamesAlt[lang])
    let colors = languageColors[lang]
    btn.addEventListener("click", function (event) {
      setLanguage(lang)
      animatePop(event, btn, 'leafy', 'pop', 6, undefined, undefined, 50, colors);
    })
    languageDiv.appendChild(btn)
  }
}

function resetLanguageFromURL() {
  // Set the language to whatever the 'l' query is set to, or English as a default
  let urlParams = new URLSearchParams(window.location.search)
  let language = urlParams.get('l')

  // Resorts to English if you attempt to use an unsupported language
  if (!languages.includes(language)) {
    language = 'en'
    const url = new URL(window.location)
    url.searchParams.delete('l')
    history.pushState(null, '', url)
  }

  setLanguageStyles(language)
}
function setLanguageStyles(language) {
  // Hide all language-specific elements except for the selected language (English by default).
  // Elements of one language inside an element of (another) language aren't translated, so this selects all the elements that need to be shown/hidden to change the language of the page. To be clear, this is jank.
  let style = document.getElementById('language-hider')
  style.textContent = "[lang]:not([lang] [lang]):not([lang='"+language+"']) {display: none;}"
  style.textContent += ".linear-langs {display:" + (language=="unlws" ? "none" : "default") + ";}"
}
function setLanguage(language) {
  // Set the URL query and styles
  // https://stackoverflow.com/a/41542008/10630826
  if ('URLSearchParams' in window) {
    const url = new URL(window.location)
    url.searchParams.set('l', language)
    history.pushState(null, '', url)
  }
  setLanguageStyles(language)
}

resetLanguageFromURL()

// Takes all the ifJS elements and makes their contents visible in a div. This is mainly so js-disabled browsers would show a reasonable webpage (in English only) instead of interspersing all languages.
window.addEventListener("load", function() {
  let templates = document.getElementsByClassName("ifJS")
  for (var i = templates.length - 1; i >= 0; --i) {
    const template = templates[i]
    // let newEl = document.createElement("div")
    // newEl.innerHTML = template.innerHTML
    template.insertAdjacentHTML("afterend", template.innerHTML)
    template.remove()
  }
})
