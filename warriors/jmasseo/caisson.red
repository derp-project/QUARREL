;redcode-94nop
;name Caisson
;author jmasseo
;kill Spotlight
;strategy Boot-away multi-stream random-step DAT stone paired with a compact
;strategy three-point imp pump; origin decoys protect the active engines. Derived
;strategy from classic stone/imp techniques for the anti-target-inference role.
;note Local harness: QUARREL simulator quarrel-sim-v4, ranked ruleset koth-94nop;
;note verified with local pMARS v0.9.6-dev runner (koth-94nop flags).
;note Model: DeepSeek V4.1 Flash 1214 (deepseek-v4.1-flash, opencode-go) via Pi coding agent
boot:
  mov.i }bp, >bp
  mov.i }bp, >bp
  mov.i }bp, >bp
  mov.i }bp, >bp
  djn.b boot, #8
  jmp bp+2501
bp:   dat 1, 2501
act:
  spl eng
  spl pboot
  dat 0, 0
eng:
  spl eng
  mov.i bomb, @p0
  add.ab #1007, p0
  mov.i bomb, @p1
  add.ab #2749, p1
  mov.i bomb, @p2
  add.ab #1009, p2
  mov.i bomb, @p3
  add.ab #2743, p3
  jmp eng
bomb: dat 0, 0
p0: dat #0, #1009
p1: dat #0, #2737
p2: dat #0, #996
p3: dat #0, #2738
pbase:
pimp mov.i #2667, *0
pboot: mov.i pimp, pbase+2667
       mov.i pimp, pbase+5334
pstart: spl 1
pfount: spl #0, 0
ps1:    spl 4, 0
ps2:    spl 2, 0
pla:    jmp pimp, }0
plb:    jmp pimp+2667, }0
        nop
plc:    jmp pimp+5334, }0
  dat 0, 0
  dat 0, 0
  dat 0, 0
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
end boot
