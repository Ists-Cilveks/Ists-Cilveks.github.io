const phi = (1+5**(1/2))/2
const logphi = Math.log(phi)

const Unnatural = {
  base: 9,
  UTF8Digits: {
    "0":"1", "1":"φ", "2":"θ", "3":"ᘔ", "4":"ᘔ<sub>φ</sub>", "5":"ᘔ<sub>θ</sub>", "6":"ε", "7":"ε<sub>φ</sub>", "8":"ε<sub>θ</sub>",
    ".":".", "-":"/",
  },
  // altTexts:{"0":"one", "1":"phi", "2":"theta", "3":"ona", "4":"ophi", "5":"othey", "6":"epsilon", "7":"epsiphi", "8":"epsithey",
  // ".":"point", "-":"slash",},
  altTexts:{"1":"one", "2":"phi", "3":"theta", "4":"ona", "5":"ophi", "6":"othey", "7":"epsilon", "8":"epsiphi", "9":"epsithey",
  "dot":"point", "-":"slash",},
  inputTransformations: {"1":"0","2":"1","3":"2","4":"3","5":"4","6":"5","7":"6","8":"7","9":"8",".":".","-":"/"},

  digit_utf8: function(d){
    if (d in this.UTF8Digits) {
      return this.UTF8Digits[d]
    }
    return d
  },
  digit_svg: function(d){
    let text = document.createTextNode(d)
    if (d in this.UTF8Digits) {
      if (d == "-") return text
      if (d == ".") d = "dot"
      else d = String(1+Number(d))
      
      let w = 800
      let h_em = 1
      let id = "unnatural-"+d
      let font = document.getElementById("unnatural-font")
      if (font) {
        let el = font.getElementById(id)
        if (!el) return text
        let neww = el.getAttribute("horiz-adv-x").split(",")[0]
        if (neww) {
          w = Number(neww)
        }
      }
      let w_em = h_em*w/1000

      let container = document.createElement("span")
      container.style = "height: "+h_em+"em; width: "+w_em+"em; display: inline-block; position: relative"
      let svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
      container.appendChild(svg)
      svg.style = "height: "+h_em+"em; position: absolute; left: -0.13em;"
      svg.setAttribute("viewBox", "0 0 1000 1000")
      var title = document.createElementNS("http://www.w3.org/2000/svg", 'title')
      title.innerHTML = this.altTexts[d]
      svg.appendChild(title)
      var use = document.createElementNS("http://www.w3.org/2000/svg", 'use')
      use.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", "#"+id)
      svg.appendChild(use)
      return container
    }
    return text
  },

  to_float: function(s) {
    if (s == "" || s == ".") return undefined
    let newS = ""
    for (let i = 0; i < s.length; i++) {
      newS += this.inputTransformations[s[i]]
    }
    s = newS
    s = s.split(".")
    let integerPart = s[0]
    let res
    if (integerPart == "") res = 0
    else res = Number.parseInt(integerPart, this.base)
    if (s.length > 1) {
      let pastDecimal = s[1]
      if (pastDecimal != "") {
        let fractionalPart = Number.parseInt(pastDecimal, this.base)
        res += fractionalPart / this.base ** pastDecimal.length
      }
    }
    return Math.exp(res*logphi) // Interpret number in base 9
  },

  represent_standard: function(v) {
    return (Math.log(v)/logphi).toString(this.base) // Represent in base 9
  },
  represent_utf8: function(v) {
    let standardRepresentation = this.represent_standard(v)
    let res = ""
    for (const digit of standardRepresentation) {
      res += this.digit_utf8(digit)
    }
    return res
  },

  writeUnnaturalToOutput_utf8: function(out, val) {
    out.innerHTML = this.represent_utf8(val)
  },
  writeUnnaturalToOutput_svg: function(out, val) {
    let standardRepresentation = this.represent_standard(val)
    out.innerHTML = ""
    for (const digit of standardRepresentation) {
      out.appendChild(this.digit_svg(digit))
    }
  },

  writeUnnaturalToOutput: function(out, val) {
    this.writeUnnaturalToOutput_svg(out, val)
  },

  replaceSpecialElements: function(document) {
    for (const digit of "012345678.") {
      let classSuffix = digit
      if (digit==".") classSuffix = "dot"
      else classSuffix = String(Number(digit)+1)
      for (let el of document.getElementsByClassName("unnatural-"+classSuffix)) {
        let prettyNumber = this.digit_svg(digit)
        el.innerHTML = ""
        prettyNumber.style.fontSize = "163%"
        prettyNumber.style.bottom = "-0.25em"
        el.appendChild(prettyNumber)
      }
    }
  },
  replaceDigitsInTextNode: function(node) {
    let text = node.textContent
    let resList = []
    let chunk = ""
    for (const char of text) {
      if (char in this.inputTransformations) {
        resList.push(document.createTextNode(chunk))
        chunk = ""
        resList.push(this.digit_svg(this.inputTransformations[char]))
      }
      else {
        chunk += char
      }
    }
    if (chunk != "") resList.push(document.createTextNode(chunk))

    if (resList.length == 1 && resList[0].nodeType == Node.TEXT_NODE) {
      return
    }
    else if (resList.length > 1) {
      let res = document.createElement("span")
      // res.contentEditable = "true"
      for (const child of resList) {
        res.appendChild(child)
      }
      node.replaceWith(res)
    }
    else return
  },
  replaceDigits: function(container) {
    let unhandledStack = [null]
    let el = container.firstChild
    while (unhandledStack.length > 0) {
      if (!el) {
        el = unhandledStack.pop()
      }
      else if (el.nodeType == Node.TEXT_NODE) {
        this.replaceDigitsInTextNode(el)
        el = el.nextSibling
      }
      else {
        unhandledStack.push(el.nextSibling)
        el = el.firstChild
      }
    }
    
    // for (const digit of "012345678.") {
    //   let classSuffix = digit
    //   if (digit==".") classSuffix = "dot"
    //   else classSuffix = String(Number(digit)+1)
    //   for (let el of document.getElementsByClassName("unnatural-"+classSuffix)) {
    //     let prettyNumber = this.digit_svg(digit)
    //     el.innerHTML = ""
    //     prettyNumber.style.fontSize = "163%"
    //     prettyNumber.style.bottom = "-0.25em"
    //     el.appendChild(prettyNumber)
    //   }
    // }
  },

  fontLoaded: false,
  onFontLoadFunctions: [],
  onFontLoad: function() {
    this.fontLoaded = true
    for (const f of this.onFontLoadFunctions) {
      f()
    }
  },
  addOnFontLoadListener: function(f) {
    if (!this.fontLoaded) this.onFontLoadFunctions.push(f)
    else f()
  },
}

insertSVG("images/unnatural font.svg", undefined, function(){
  Unnatural.onFontLoad()
})
