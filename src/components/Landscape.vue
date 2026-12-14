<script setup>
// Stable silhouettes across re-renders
let seed = 53
function random() {
  seed = (16807 * seed) % 2147483647
  return seed / 2147483647
}
function forest(start, end, step, ground, height) {
  const trees = []
  for (let x = start; x < end; x += step * (0.35 + random())) {
    const h = height(x) * (0.32 + random() * 0.8)
    trees.push('translate(' + x + ' ' + ground(x) + ') scale(' + h / 100 + ')')
  }
  return trees
}
const back = forest(
  760,
  1210,
  3,
  (x) => 209 - (x - 760) * 0.17 + Math.sin(x / 35) * 6,
  () => 22,
)
const middle = forest(
  310,
  739,
  3,
  (x) => 174 + (x - 310) * 0.096 + Math.sin(x / 26) * 4,
  () => 25,
)
const front = forest(
  905,
  1210,
  6,
  (x) => 264 - (x - 905) * 0.29 + Math.sin(x / 31) * 7,
  (x) => 28 + (x - 905) * 0.18,
)
const shore = forest(
  390,
  640,
  6,
  (x) => 198 + (x - 390) * 0.24,
  (x) => 70 - (x - 390) * 0.18,
)
const ripples = Array.from({ length: 75 }, () => ({
  x: 580 + random() * 480,
  y: 211 + random() * 50,
  w: 4 + random() * 50,
}))
</script>
<template>
  <svg
    class="scene"
    viewBox="0 0 1200 260"
    preserveAspectRatio="xMaxYMid slice"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="sky" x2="0" y2="1">
        <stop stop-color="#b5dcd7" />
        <stop offset=".58" stop-color="#fff1cd" />
        <stop offset="1" stop-color="#ffce87" />
      </linearGradient>
      <linearGradient id="mist">
        <stop offset=".36" stop-color="#e3efe2" />
        <stop offset=".60" stop-color="#e3efe2" stop-opacity="0" />
      </linearGradient>
      <linearGradient id="lake" x2="0" y2="1">
        <stop stop-color="#ffe4ab" />
        <stop offset="1" stop-color="#7fb5a4" />
      </linearGradient>
      <path
        id="pine"
        d="M0 -100 -4 -79 -2 -80 -8 -65 -5 -66 -11 -53 -6 -55 -15 -39 -9 -41 -17 -28 -12 -30 -21 -12 -10 -15 -17 -7 -2 -10 -2 5 2 5 2 -11 18 -6 13 -15 20 -13 10 -32 17 -29 8 -45 13 -41 6 -57 10 -54 4 -70 7 -68 2 -82 4 -80Z"
      />
      <filter id="grain">
        <feTurbulence
          type="fractalNoise"
          baseFrequency=".67"
          numOctaves="3"
          stitchTiles="stitch"
        />
      </filter>
    </defs>
    <path fill="url(#sky)" d="M0 0H1200V260H0Z" />
    <circle cx="874" cy="99" r="77" fill="#fff5bb" opacity=".27" />
    <circle cx="874" cy="99" r="55" fill="#fff5c3" />
    <path
      fill="#fff9df"
      opacity=".8"
      d="M550 77q45 -4 57 -13t44 -2q18 -11 40 4l83 9ZM930 48l58 -7q37 -25 66 -4l80 8ZM740 99l53 -7 68 6Z"
    />
    <path
      fill="#c6c9aa"
      d="M400 175 710 98 749 112 781 106 848 135 904 125 987 86 1200 115V230H400Z"
    />
    <path
      fill="#8bb8aa"
      d="M340 165 560 101 597 108 666 68 702 94 718 92 800 144 858 159 989 90 1015 86 1086 38 1145 82 1200 66V220H340Z"
    />
    <path
      fill="#f3efcf"
      d="M603 105 666 68 702 94 718 92 756 117 707 101 689 103 664 83 651 99 653 88ZM1015 86 1086 38 1145 82 1092 57 1102 71 1079 56 1056 77 1061 64Z"
    />
    <path
      fill="#5c998e"
      d="M664 144 724 122 805 163 867 175 936 141 947 143 1032 101 1057 103 1086 77 1102 92 1174 50 1200 54V220H500Z"
    />
    <path
      fill="#478678"
      d="M400 213V92L557 119 633 152 695 158 777 188 827 198 975 162 1200 87V214Z"
    />
    <path fill="url(#lake)" d="M300 202H1200V260H300Z" />
    <path
      fill="#fff2b7"
      d="M852 202h48l-8 9 32 4-47 4 22 3-56 2 17-5-31-3 40-6Z"
    />
    <rect
      v-for="(r, i) in ripples"
      :key="i"
      :x="r.x"
      :y="r.y"
      :width="r.w"
      height="1.6"
      rx="1"
      fill="#fff4ce"
      opacity=".55"
    />
    <g fill="#28665b">
      <path d="M755 201L1200 121V229L1010 221Z" />
      <use v-for="t in back" :key="t" href="#pine" :transform="t" />
    </g>
    <g fill="#245e50">
      <path d="M300 165L744 210 803 221H300Z" />
      <use v-for="t in middle" :key="t" href="#pine" :transform="t" />
    </g>
    <g fill="#123f37">
      <path d="M360 181L687 260H360ZM893 260L1200 158V260Z" />
      <use
        v-for="t in [...front, ...shore]"
        :key="t"
        href="#pine"
        :transform="t"
      />
    </g>
    <g fill="#0b332f">
      <use href="#pine" transform="translate(1160 230) scale(2.23)" />
      <use href="#pine" transform="translate(1108 250) scale(1.64)" />
      <use href="#pine" transform="translate(1196 258) scale(1.92)" />
      <path d="M979 260Q1148 197 1200 204V260Z" />
    </g>
    <path
      fill="none"
      stroke="#214c43"
      stroke-width="2.3"
      stroke-linecap="round"
      d="M753 55q8 0 12 6 3-9 13-11M722 39q6 0 9 4 3-6 10-7M793 74q5-1 8 3 2-6 8-7"
    />
    <rect width="1200" height="260" filter="url(#grain)" opacity=".115" />
    <path fill="url(#mist)" d="M0 0H1200V260H0Z" />
  </svg>
</template>
