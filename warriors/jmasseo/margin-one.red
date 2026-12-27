;redcode-94nop
;name Margin One
;author jmasseo
;strategy Grid quick-scan first: paired-stride probes guard against self-hits and
;strategy carpet the hit region with DAT. It then hands off to a self-fountain
;strategy spiral imp pump plus a dense launch-paper for the long game.
;note Local harness: QUARREL simulator quarrel-sim-v4, ranked ruleset koth-94nop
;note Model: DeepSeek V4.1 Flash 1214 (deepseek-v4.1-flash, opencode-go) via Pi coding agent
qptr  dat #40, #120
qloop:
  add.f qinc, qptr
  cmp.i *qptr, @qptr
  jmp qhit
qdec:
  djn qloop, qcnt
  jmp main
qhit:
  slt.a #(pend-qptr+100), qptr
  jmp qskip
  slt.a #7820, qptr
  jmp qa_ok
  jmp qskip
qa_ok:
  slt.ab #(pend-qptr+100), qptr
  jmp qskip
  slt.ab #7820, qptr
  jmp qb_ok
  jmp qskip
qb_ok:
  sub.ba qback, qptr
qclear:
  mov.i qbomb, }qptr
  mov.i qbomb, }qptr
  mov.i qbomb, }qptr
  mov.i qbomb, }qptr
  mov.i qbomb, }qptr
  mov.i qbomb, }qptr
  mov.i qbomb, }qptr
  mov.i qbomb, }qptr
  djn qclear, qccnt
  jmp main
qskip:
  jmp qdec
qinc  dat #160, #160
qcnt  dat #0, #50
qback dat #0, #100
qbomb dat 0, 0
qccnt dat #0, #35
main:
  spl paper
  spl pboot
  dat 0, 0
paper:
pgo:   mov.ab #(plast-pgo+1), #0
ploop: mov.i <pgo, <pdest
pmb:   mov.i pbomb, @pb1
padd:  add.ab #2047, pb1
pjmn:  jmn ploop, pgo
pspl:  spl pgo
pdest: jmz @0, 7259
pb1:   dat #0, #5450
pbomb: dat 0, 0
plast equ pbomb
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
pend equ dec19
end qloop
