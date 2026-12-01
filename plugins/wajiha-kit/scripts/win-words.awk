# Reads one PowerShell or cmd.exe command line and prints it as records for guard-bash.sh:
#   W<word>   a word of the current command (quotes removed, backslashes kept: C:\Users stays C:\Users)
#   E         the end of a command (; | & && || a line break, and the brackets of a script block)
# Usage: awk -v dialect=ps|cmd -f win-words.awk
# Not a full parser: the words of each simple command, which is what the guards judge. Expressions are not evaluated.
BEGIN { RS = "\001"; ORS = ""; word = ""; has = 0; n = 0; first = 1 }

function flush() {
  if (has) {
    if (n == 0 && (word == "&" || word == ".")) { word = ""; has = 0; return }
    gsub("\n", "\036", word)
    print "W" word "\n"; n++
  }
  word = ""; has = 0
}
function endcmd() { flush(); if (n > 0) print "E\n"; n = 0 }

{
  text = $0
  len = length(text)
  i = 1
  while (i <= len) {
    c = substr(text, i, 1)
    if (c == "'") {
      has = 1; i++
      while (i <= len) {
        d = substr(text, i, 1)
        if (d == "'") { if (substr(text, i + 1, 1) == "'") { word = word "'"; i += 2; continue } break }
        word = word d; i++
      }
      i++; continue
    }
    if (c == "\"") {
      has = 1; i++
      while (i <= len) {
        d = substr(text, i, 1)
        if (d == "`" && dialect == "ps") { word = word substr(text, i + 1, 1); i += 2; continue }
        if (d == "\"") { if (substr(text, i + 1, 1) == "\"") { word = word "\""; i += 2; continue } break }
        word = word d; i++
      }
      i++; continue
    }
    if (c == "`" && dialect == "ps") { has = 1; word = word substr(text, i + 1, 1); i += 2; continue }
    if (c == "^" && dialect == "cmd") { has = 1; word = word substr(text, i + 1, 1); i += 2; continue }
    if (c == "#" && dialect == "ps" && !has) { while (i <= len && substr(text, i, 1) != "\n") i++; continue }
    if (c == " " || c == "\t" || c == "\r") { flush(); i++; continue }
    if (c == "\n" || c == ";" || c == "|" || c == "&" || c == "(" || c == ")" || c == "{" || c == "}") {
      if (c == "&" && !has && n == 0 && substr(text, i + 1, 1) != "&") { i++; continue }
      if ((c == "(" || c == "{") && has && (word == "$" || word == "@")) { word = ""; has = 0 }
      endcmd(); i++; continue
    }
    has = 1; word = word c; i++
  }
}
END { endcmd() }
