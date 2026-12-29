;redcode-94nop
;name Seawall
;author jmasseo
;kill Longshore
;strategy Boot-away padded launch-paper descendant: copies a compact paper core
;strategy to a remote offset while the origin shell and decoys absorb scanners.
;strategy Tuned for the current hill as a normalization/paper anchor.
;note Local harness: QUARREL simulator quarrel-sim-v4, ranked ruleset koth-94nop;
;note verified with local pMARS v0.9.6-dev runner (koth-94nop flags).
;note Model: DeepSeek V4.1 Flash 1214 (deepseek-v4.1-flash, opencode-go) via Pi coding agent
boot:
  mov.i }bp, >bp
  mov.i }bp, >bp
  mov.i }bp, >bp
  mov.i }bp, >bp
  djn.b boot, #5
  jmp bp+3461
bp:   dat 1, 3461
paper:
pgo:   mov.ab #(plast-pgo+1), #0
ploop: mov.i <pgo, <pdest
pmb:   mov.i pbomb, @pb1
padd:  add.ab #2177, pb1
pjmn:  jmn ploop, pgo
pspl:  spl pgo
pdest: jmz @0, 7946
pb1:   dat #0, #4354
pbomb: dat 0, 0
pad0 dat 3, 5
pad1 dat 10, 16
pad2 dat 17, 27
pad3 dat 24, 38
pad4 dat 31, 49
pad5 dat 38, 60
pad6 dat 45, 71
pad7 dat 52, 82
plast equ pad7
dec0 dat 1, 7998
dec1 dat 2, 1
dec2 dat 3, 4
dec3 dat 4, 7
dec4 dat 5, 10
dec5 dat 6, 13
dec6 dat 7, 16
dec7 dat 8, 19
dec8 dat 9, 22
dec9 dat 10, 25
dec10 dat 11, 28
dec11 dat 12, 31
dec12 dat 13, 34
dec13 dat 14, 37
dec14 dat 15, 40
dec15 dat 16, 43
dec16 dat 17, 46
dec17 dat 18, 49
dec18 dat 19, 52
dec19 dat 20, 55
dec20 dat 21, 58
dec21 dat 22, 61
dec22 dat 23, 64
dec23 dat 24, 67
dec24 dat 25, 70
dec25 dat 26, 73
dec26 dat 27, 76
dec27 dat 28, 79
dec28 dat 29, 82
dec29 dat 30, 85
dec30 dat 31, 88
dec31 dat 32, 91
dec32 dat 33, 94
dec33 dat 34, 97
dec34 dat 35, 100
dec35 dat 36, 103
dec36 dat 37, 106
dec37 dat 38, 109
dec38 dat 39, 112
dec39 dat 40, 115
dec40 dat 41, 118
dec41 dat 42, 121
dec42 dat 43, 124
dec43 dat 44, 127
dec44 dat 45, 130
dec45 dat 46, 133
dec46 dat 47, 136
dec47 dat 48, 139
dec48 dat 49, 142
dec49 dat 50, 145
dec50 dat 51, 148
dec51 dat 52, 151
dec52 dat 53, 154
dec53 dat 54, 157
dec54 dat 55, 160
dec55 dat 56, 163
dec56 dat 57, 166
dec57 dat 58, 169
dec58 dat 59, 172
dec59 dat 60, 175
dec60 dat 61, 178
dec61 dat 62, 181
dec62 dat 63, 184
dec63 dat 64, 187
dec64 dat 65, 190
dec65 dat 66, 193
dec66 dat 67, 196
dec67 dat 68, 199
dec68 dat 69, 202
dec69 dat 70, 205
dec70 dat 71, 208
dec71 dat 72, 211
dec72 dat 73, 214
dec73 dat 74, 217
dec74 dat 75, 220
dec75 dat 76, 223
end boot
