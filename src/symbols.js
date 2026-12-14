import {
  BookOpen,
  Dumbbell,
  GraduationCap,
  Droplets,
  Leaf,
  Heart,
  Music,
  Footprints,
  Sun,
  Code,
  Bike,
  Coffee,
} from '@lucide/vue'
export const symbols = [
  BookOpen,
  Dumbbell,
  GraduationCap,
  Droplets,
  Leaf,
  Heart,
  Music,
  Footprints,
  Sun,
  Code,
  Bike,
  Coffee,
]
const patterns = [
  /les|buch|read/,
  /gym|sport|train|kraft/,
  /uni|lern|stud/,
  /wasser|trink/,
  /medit|yoga/,
  /gesund/,
  /musik|piano/,
  /lauf|schritt|jogg/,
  /morgen/,
  /code|programm/,
  /rad/,
  /kaffee/,
]
export function suggested(name) {
  const match = patterns.findIndex((p) => p.test(name.toLowerCase()))
  return match < 0 ? name.length % symbols.length : match
}
