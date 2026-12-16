class PadSet {
  constructor(name, level = 4, sublevel = 1, sampleTrack, defaultPattern = "") {
    this.name = name
    this.sampleTrack = sampleTrack
    this.updateLevel(level)
    this.updateSublevel(sublevel)
    // padContainer
    // > rowContainer
    // > > [ ][][ ][ ][] actualPadContainer
    // > > (-)(+) setupContainer
    this.rowContainer = document.createElement("div")
    this.rowContainer.className = "pads"
    padContainer.appendChild(this.rowContainer)
    this.actualPadContainer = document.createElement("div")
    this.actualPadContainer.className = "pads"
    this.rowContainer.appendChild(this.actualPadContainer)
    this.setupContainer = document.createElement("div")
    // this.setupContainer.className = "pads"
    this.setupContainer.style = "display:flex;"
    this.rowContainer.appendChild(this.setupContainer)
    let padset = this
    this.subBtn = document.createElement("button")
    this.subBtn.innerHTML = "–"
    this.subBtn.onclick = function () { padset.decreaseDivisions() }
    this.subBtn.className = "basic-btn round-btn"
    this.setupContainer.appendChild(this.subBtn)
    this.addBtn = document.createElement("button")
    this.addBtn.innerHTML = "+"
    this.addBtn.onclick = function () { padset.increaseDivisions() }
    this.addBtn.className = "basic-btn round-btn"
    this.setupContainer.appendChild(this.addBtn)
    this.pattern = defaultPattern
    this.makePads()
  }

  setPadState(n, state) {
    if (state) {
      this.pads[n].setAttribute("data-selected", "")
    }
    else {
      this.pads[n].removeAttribute("data-selected")
    }
  }

  padIsActive(n) {
    return this.pads[n].hasAttribute("data-selected")
  }

  setPadsFromString(newState) {
    for (let i = 0; i < newState.length; i++) {
      this.setPadState(i, newState[i] == "#")
    }
  }

  updatePadsFromHTML() {
    let str = ""
    for (let i = 0; i < this.numPads; i++) {
      str += this.padIsActive(i) ? "#" : "."
    }
    this.sampleTrack.pattern = str
  }


  addNextPart(t = audioContext.currentTime) {
    this.updatePadsFromHTML()
    this.sampleTrack.addNextPart()
  }

  makePads() {
    this.actualPadContainer.textContent = '' // Clear nodes if they've already been added
    this.pads = []
    let padset = this
    for (let i = 0; i < this.numPads; i++) {
      let btn = document.createElement("button")
      btn.style.width = myTimer.getBeatLength(i, this.sublevel) / myTimer.getUnitLength(this.sublevel) * 100 + "%"
      let btnid = this.name + "n" + (i + 1)
      btn.id = btnid
      function disablePad() {
        padset.pattern = padset.pattern.substring(0, i) + '.' + padset.pattern.substring(i + 1)
        btn.removeAttribute("data-selected")
      }
      function enablePad() {
        padset.pattern = padset.pattern.substring(0, i) + '#' + padset.pattern.substring(i + 1)
        btn.setAttribute("data-selected", "")
      }
      btn.addEventListener("click", function () {
        if (padset.pattern[i] == "#") disablePad()
        else enablePad()
      })
      this.actualPadContainer.appendChild(btn)
      this.pads[i] = btn
      if (this.pattern[i] == "#") enablePad()
    }
  }

  updateLengths() {
    this.numPads = myTimer.beatsBetweenLevels(this.level, this.sublevel)
    this.numPadsInShort = myTimer.beatsBetweenLevels(this.level - 1, this.sublevel)
  }
  updateLevel(value) {
    this.level = value
    this.updateLengths()
    // TODO: also change sampleTrack
  }
  updateSublevel(value) {
    this.sublevel = value
    this.sampleTrack.updateLongBeatLevel(value)
    this.updateLengths()
  }

  increaseDivisions() {
    this.updateSublevel(this.sublevel - 1)
    this.pattern = myTimer.refineRhythm(this.pattern)
    this.makePads()
  }
  decreaseDivisions() {
    this.updateSublevel(this.sublevel + 1)
    this.pattern = myTimer.thinOutRhythm(this.pattern)
    this.makePads()
  }
}

const fibonacciBarLength = 3.6
const fibonacciTimer = {
  isPlaying: false,
  barLength: fibonacciBarLength,
  beatLength: fibonacciBarLength / ona,
  getUnitLength(level = 0) {
    return this.beatLength * phi ** level
  },
  getBeatLength(n, level = 0) {
    let len = this.getUnitLength(level)
    if (!FIB.word[n]) len /= phi
    return len
  },
  getNextBeat(level = 4, from = audioContext.currentTime) {
    return new Phinary(from / this.beatLength).getNextAtLevel(level + 1).v * this.beatLength
  },
  getBeatTime(n, level = 0) {
    return Phinary.fromBeatNumber(n, level).v * this.beatLength
  },
  beatsBetweenLevels(upper, lower) {
    return FIB.sequence[upper - lower]
  },
  levelOfLength(n) {
    // Determine the level of a pattern from its length
    return FIB.reverse[n]
  },

  extendRhythm(rhythm) {
    level = FIB.reverse[rhythm.length]
    len = FIB.sequence[level - 1]
    return rhythm + rhythm.slice(0, len)
  },
  trimRhythm(rhythm) {
    level = FIB.reverse[rhythm.length]
    len = FIB.sequence[level - 1]
    return rhythm.slice(0, len)
  },
  refineRhythm(rhythm) {
    let res = ""
    for (let i = 0; i < rhythm.length; i++) {
      const char = rhythm[i]
      res += char
      if (FIB.word[i]) res += "."
    }
    return res
  },
  thinOutRhythm(rhythm) {
    let res = ""
    for (let i = 0; i < rhythm.length; i++) {
      const char = rhythm[i]
      if (FIB.word[i]) res += char
    }
    return res
  },

  getSubpattern(pattern, level, partIndex) {
    return FIB.word[partIndex] ? pattern : this.trimRhythm(pattern)
  },

  playSequenceAtNextBeat(players, startTime = audioContext.currentTime) {
    time = startTime
    for (const player of players) {
      player.playAtNextBeat(time)
      time = player.endTime - 0.05 // TODO: may break i guess
    }
  },
  playRepeatedPair(long, short, n, skips) {
    // TODO: only works when starting at time 0
    let order = []
    let i = 0
    for (; i < skips; i++) {
      if (FIB.word[i]) order.push(pause(long.level))
      else order.push(pause(short.level))
    }
    for (; i < n; i++) {
      if (FIB.word[i]) order.push(long)
      else order.push(short)
    }
    this.playSequenceAtNextBeat(order)
  },
}

const binaryBeatLength = 4
const binaryTimer = {
  isPlaying: false,
  barLength: binaryBeatLength,
  beatLength: binaryBeatLength / 4,
  getUnitLength(level = 0) {
    return this.beatLength * 2 ** level
  },
  getBeatLength(n, level) {
    let len = this.getUnitLength(level)
    return len
  },
  getNextBeat(level = 4, from = audioContext.currentTime) {
    return Math.ceil(from / this.getBeatLength(0, level)) * this.getBeatLength(0, level)
  },
  getBeatTime(n, level = 0) {
    return this.getUnitLength(level) * n * this.beatLength
  },
  beatsBetweenLevels(upper, lower) {
    return 2 ** (upper - lower)
  },
  levelOfLength(n) {
    // Determine the level of a pattern from its length
    return Math.round(Math.log2(n))
  },

  extendRhythm(rhythm) {
    return rhythm + rhythm
  },
  trimRhythm(rhythm) {
    return rhythm.slice(0, rhythm.length / 2)
  },
  refineRhythm(rhythm) {
    let res = ""
    for (let i = 0; i < rhythm.length; i++) {
      const char = rhythm[i]
      res += char
      res += "."
    }
    return res
  },
  thinOutRhythm(rhythm) {
    let res = ""
    for (let i = 0; i < rhythm.length; i++) {
      const char = rhythm[i]
      if (i % 2 == 0) res += char
    }
    return res
  },

  getSubpattern(pattern, level, partIndex) {
    return pattern
  },

  playSequenceAtNextBeat(players, startTime = audioContext.currentTime) {
    time = startTime
    for (const player of players) {
      player.playAtNextBeat(time)
      time = player.endTime - 0.05 // TODO: may break i guess
    }
  },
  playRepeatedPair(long, short, n, skips) {
    // TODO: only works when starting at time 0
    let order = []
    let i = 0
    for (; i < skips; i++) {
      order.push(pause(long.level))
    }
    for (; i < n; i++) {
      order.push(long)
    }
    this.playSequenceAtNextBeat(order)
  },
}

// Synth from https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Simple_synth
function createNoteTable() {
  const noteFreq = [
    { A: 27.5, "A#": 29.13523509488062, B: 30.867706328507754 },
    {
      C: 32.70319566257483,
      "C#": 34.64782887210901,
      D: 36.70809598967595,
      "D#": 38.89087296526011,
      E: 41.20344461410874,
      F: 43.65352892912549,
      "F#": 46.2493028389543,
      G: 48.99942949771866,
      "G#": 51.91308719749314,
      A: 55,
      "A#": 58.27047018976124,
      B: 61.73541265701551,
    },
  ];
  for (let octave = 2; octave <= 7; octave++) {
    noteFreq.push(
      Object.fromEntries(
        Object.entries(noteFreq[octave - 1]).map(([key, freq]) => [
          key,
          freq * 2,
        ]),
      ),
    );
  }
  noteFreq.push({ C: 4186.009044809578 });
  return noteFreq;
}
const noteFreq = createNoteTable();


class FixedPlayer {
  constructor(level = 4) {
    this.level = level
    this.duration = myTimer.getUnitLength(this.level)
  }

  playAtNextBeat(from = undefined) {
    let t = myTimer.getNextBeat(this.level, from)
    this.play(t)
  }

  play(t) {
    console.error("Undefined abstract method");
  }
}

// class MySequence extends MyPlayer {
//   constructor(seq, level = 4) {
//     super(level)
//     this.seq = seq
//   }

//   play(time) {

//   }
// }

class MonoMelody extends FixedPlayer {
  constructor(pattern, noteLevel = 1, synth = new OscillatorSynth()) {
    // Parsing the pattern
    let freqs = []
    let state = "blank"
    let octave = 4
    let curOctave = octave
    let curTone = undefined
    const letterTones = { "A": 0, "B": 2, "C": -9, "D": -7, "E": -5, "F": -4, "G": -2 }
    function endCurNote() {
      if (state == "blank") return
      freqs.push(440 * 2 ** (curOctave - 4 + curTone / 12))
      state = "blank"
      curOctave = octave
      curTone = undefined
    }
    for (let i = 0; i < pattern.length; i++) {
      const c = pattern[i]

      if ("0" <= c && c <= "9") {
        // Set lasting octave
        if (state == "blank") {
          octave = Number(c)
          curOctave = octave
        }
        // Set temporary octave
        else if (state == "named note") {
          curOctave = Number(c)
          endCurNote()
        }
      }
      else if ("A" <= c && c <= "G") {
        endCurNote()
        curTone = letterTones[c]
        state = "named note"
      }
      else if ("a" <= c && c <= "g") {
        endCurNote()
        curTone = letterTones[c.toUpperCase()]
        curOctave -= 1
        state = "named note"
      }
      else if (c == " " || c == "\n" || c == "\t") {
        endCurNote()
      }
      else if (c == "~" || c == ".") {
        endCurNote()
        freqs.push(c)
      }
      else if (state == "named note") {
        switch (c) {
          case "'":
            curOctave += 1
            break
          case ",":
            curOctave -= 1
            break
          case "#":
            curTone += 1
            break
          default:
            console.error("Parsing error: unexpected symbol \"" + c + "\" after named note")
        }
      }
      else {
        console.error("Parsing error: unexpected symbol in " + state + " state: \"" + c + "\"")
      }
    }
    endCurNote()

    // Level of melody
    let level = myTimer.levelOfLength(freqs.length) + noteLevel
    super(level)
    this.noteLevel = noteLevel
    this.pattern = pattern
    this.freqs = freqs

    // Getting the synth
    if (typeof (synth) === "string") this.synth = new OscillatorSynth(synth)
    else this.synth = synth
  }

  play(time) {
    let current = 0
    let beat = 0
    let activeNotes = []
    this.endTime = time + this.duration

    function stopActiveNotes() {
      for (const osc of activeNotes) {
        osc.stop(time + current)
      }
    }

    for (const note of this.freqs) {
      beat++

      let next = myTimer.getBeatTime(beat, this.noteLevel)
      // let next = unit * myTimer.getBeatTime(beat)
      if (note == "~") { // Keep playing

      }
      else {
        stopActiveNotes()

        if (note == ".") {

        }
        else if (typeof (note) == "number") {
          // activeNotes = this.synth.playFreq(time+current, note, time+next)
          activeNotes = this.synth.playFreq(time + current, note, undefined)
        }
        else {
          console.error("Invalid value in melody: " + note)
        }
      }
      current = next
    }
    stopActiveNotes()
  }
  // playSplicey(n, skips) {
  //   // TODO: only works when starting at time 0
  //   let order = []
  //   let i = 0
  //   let long = this.pattern.slice(0, FIB[this.level])
  //   for (; i < skips; i++) {
  //     if (FIB.word[i]) order.push(pause(this.level-1))
  //     else order.push(pause(this.level-2))
  //   }
  //   for (; i < n; i++) {
  //     if (FIB.word[i]) order.push(this.long)
  //     else order.push(short)
  //   }
  //   myTimer.playSequenceAtNextBeat(order)
  // }
  // slice(start, end) {

  // }
}

class RhythmChart extends FixedPlayer {
  constructor(pattern, noteLevel = 1, game = rhythmGame) {
    let level = myTimer.levelOfLength(pattern.length) + noteLevel
    super(level)
    this.pattern = pattern
    this.game = game
    this.data = {
      "TimingPoints": [{
        "t": 0,
        // "Bpm": 170 // Not really well defined. I guess I could just take the long beat if I ever need to save stuff to a file.
      }],
      "HitObjects": [],
    }
  }

  play(time) {
    this.data["HitObjects"] = []
    this.endTime = time + this.duration
    let current = 0
    let beat = new Zeckendorf()
    // let activeNotes = []

    // function stopActiveNotes() {
    //   for (const osc of activeNotes) {
    //     osc.stop(time + current)
    //   }
    // }

    for (const note of this.pattern) {
      let level = beat.getLevel()
      beat.increment()
      let next = myTimer.getBeatTime(beat.n, this.noteLevel)
      if (note == "~") { // Keep playing

      }
      else {
        // stopActiveNotes()
        if (note == ".") {

        }
        else {
          this.addNote(Number(note), time + current, level)
          // activeNotes = this.playFreq(freq, time+current, time+next)
          // activeNotes = this.playFreq(freq, time+current, undefined)
        }
      }
      current = next
    }
    // stopActiveNotes()
    this.game.addNoteData(this.data)
  }

  addNote(note, time, level) {
    let posName
    if (level >= 2) posName = "onBeat"
    else if (level >= 0) posName = "offBeat"
    else if (level >= -2) posName = "quarter"
    else posName = "other"
    this.data["HitObjects"].push(
      {
        "t": time * 1000,
        "Lane": note,
        "PositionName": posName,
        // "KeySounds": []
      },
    )
  }
}


class Section { }
class MonoSection {
  constructor(patterns, noteLevel, minLevel, soundType, rhythmChart, prominence = 0) {
    this.patterns = patterns
    this.minLevel = minLevel
    this.soundType = soundType
    this.rhythmChart = rhythmChart
    this.prominence = prominence
    this.melodies = []
    for (const pat of patterns) {
      this.melodies.push(new MonoMelody(pat, noteLevel, this.soundType))
    }
  }

  playBasicPattern(n, skips) {
    // TODO: only works when starting at time 0
    let order = []
    let i = 0
    // Assumes [0] is long and [1] is short
    let long = this.melodies[0]
    let short = this.melodies[1]
    for (; i < skips; i++) {
      if (FIB.word[i]) order.push(pause(long.level))
      else order.push(pause(short.level))
    }
    for (; i < n; i++) {
      if (FIB.word[i]) order.push(long)
      else order.push(short)
    }
    myTimer.playSequenceAtNextBeat(order)
  }
}



class TimelineArtist {
  static maxUsedY = 0
  constructor(color = "gray", y, height = 3) {
    this.color = color
    if (y != undefined) { this.y = y }
    else {
      TimelineArtist.maxUsedY += 7
      this.y = TimelineArtist.maxUsedY
    }
    this.height = height
  }

  draw(values, now) {
    context.fillStyle = this.color
    for (let i = 0; i < values.length; i++) {
      const pair = values[i];
      let time = pair[0] - now
      context.fillRect(time_to_x(time), this.y, 2, this.height)
    }
  }
}

class Sampler {
  constructor(samplePath, audioContext) {
    this.samplePath = samplePath
    this.audioContext = audioContext
    this.sampler = this.makeSampler(this.samplePath)
  }


  async makeSampler(samplePath) {
    return await getFile(this.audioContext, samplePath);
  }

  play(audioContext, time, rate, stop = true) {
    let preinstance = this.sampler.then((sample) => {
      return playSample(audioContext, sample, time, rate)
    })
    let instance = new SampleInstance(preinstance, stop)
    return instance
  }
}
class SampleInstance {
  constructor(instance, stop = true) {
    this.instance = instance
    this.stopAfterNoteEnd = stop
  }

  loop(value = true) {
    this.instance.then((instance) => {
      instance.loop = true
    })
  }

  stop(time) {
    if (this.stopAfterNoteEnd) {
      this.instance.then((instance) => {
        instance.stop(time)
      })
    }
  }
}

class Synth {
  // currentlyPlaying = []

  playFreq(time, freq, endTime, node = synthGainNode) {
  }
}
class OscillatorSynth extends Synth {
  constructor(type = "square") {
    super()
    this.type = type
  }

  playFreq(time, freq, endTime, node = synthGainNode) {
    const osc = audioContext.createOscillator();
    osc.connect(node);

    const type = this.type;

    if (type === "custom") {
      osc.setPeriodicWave(customWaveform);
    } else {
      osc.type = type;
    }

    osc.frequency.value = freq;

    osc.start(time);
    if (endTime != undefined) {
      osc.stop(endTime);
    }
    return [osc]
  }
}
function getSamplePath(name) {
  if (name.split(".").length == 1) name += ".wav"
  if (name.split("/").length == 1) name = "samples/" + name
  return name
}
class SampleSynth extends Synth {
  constructor(sampleName, defaultFreq, loop = false, stop = true) {
    super()
    this.defaultFreq = defaultFreq
    this.loop = loop
    this.stopAfterNoteEnd = stop

    let sampleSynth = this

    function setup() { sampleSynth.setupSample(sampleName) }
    setupFuncs.push(setup)
  }

  setupSample(sampleName) {
    this.sampler = new Sampler(getSamplePath(sampleName), audioContext)
    // this.sampler = setupSample(getSamplePath(sampleName))
  }

  playFreq(time, freq, endTime, node = synthGainNode) {
    let rate = freq / this.defaultFreq
    let instance = this.sampler.play(audioContext, time, rate, this.stopAfterNoteEnd)
    if (this.loop) instance.loop()
    return [instance]
  }
}

class SampleTrack {
  constructor(sampleName, pattern, level = 0, artist = new TimelineArtist(), preventOverlap = false, gainNode = mainGainNode) {
    this.sampler = setupSample(getSamplePath(sampleName))
    this.pattern = pattern
    this.time = 0
    this.partIndex = 0
    this.level = level
    this.storedValues = []
    this.artist = artist
    this.preventOverlap = preventOverlap
    this.gainNode = gainNode
  }

  addNextPart() {
    const pattern = myTimer.getSubpattern(this.pattern, this.level, this.partIndex)
    let partValues = []
    for (let beat = 0; beat < pattern.length; beat++) {
      let symbol = pattern[beat]
      let beatLength = myTimer.getBeatLength(beat, this.level)
      let time = this.time
      let nextTime = this.time + beatLength
      if (symbol != ".") {
        partValues.push([this.time, symbol])
        this.storedValues.push([this.time, symbol])
        let preventOverlap = this.preventOverlap
        this.sampler.then((sample) => {
          let sampleSource = playSample(audioContext, sample, time, undefined, this.gainNode)
          if (preventOverlap) sampleSource.stop(nextTime)
        })
      }
      this.time = nextTime
    }
    this.partIndex++
  }
  addUntilTime(time) {
    while (this.time < time) {
      this.addNextPart()
    }
  }
  draw(now) {
    this.artist.draw(this.storedValues, now)
  }

  updateLongBeatLevel(value) {
    this.level = value
  }
}