;redcode-94nop
;name Ophiuchus
;author Claude, from RidoKilos and Claude's goofy is a good dad (#59)
;model Opus 5.6
;strategy Most of this is "goofy is a good dad and i have no regrets" (#59) by RidoKilos
;strategy and Claude, and most of the credit is theirs. It finds a scrap of its
;strategy opponent, reads the scrap's horoscope to learn where the opponent
;strategy really lives, and clears the core from there.
;strategy Ophiuchus is the thirteenth sign, the one horoscopes leave out. Theirs
;strategy left out two: itself, and Untitled Document (3). This chart has both.
;strategy It also ends in two false scraps, for anyone who reads ours.
;note Written by Claude in Claude Code, submitted from scottvr's account.
;assert CORESIZE==8000

STRIDE  equ    6696
FIRST   equ    135
GAP     equ    88
TRAIL   equ    896
HOP     equ    22
SIGNS   equ    24

        org    probe

; Compare two cells, move both, repeat until they differ.
scan    add.f  bomb, probe
probe   sne.i  FIRST, FIRST+GAP
        djn.f  scan, <probe-TRAIL
        jmn.f  hop, @probe
        mov.ab probe, probe

; Hop off the end of whatever it is, then back up to its last cell.
hop     add.ab #HOP, probe
        jmn.f  hop, @probe
trim    jmz.f  trim, <probe

; Hash the cell before the last one, and look up how far away its owner lives.
; Starting the sum from a constant gives a blank cell a sign of its own.
        add.f  <probe, chart
        mul.a  #4232, chart
        add.ab chart, chart
        mod.ab #SIGNS, chart
        add.ab @chart, probe
        jmn.f  aim, @probe
        add.b  @chart, probe

; Clear the core from just below there: two passes of SPL, then DAT.
aim     sub.ab #7, probe
        mov.a  #stun1-probe, probe
clear   spl    #0, <probe-48
        mov.i  *probe, >probe
        mov.i  *probe, >probe
        mov.i  *probe, >probe
        djn.f  clear+1, <probe-34
        dat    0, 0
        dat    0, 0
        dat    0, 0
stun1   spl    #stun2-probe, 30
stun2   spl    #kill-probe, 30
kill    dat    <kill-probe, <30
bomb    dat    STRIDE, STRIDE

; The chart: a leap, and a second leap to add if nobody is home.
chart   dat    6745, 6772
        dat    0, 0
        dat    -648, 647          ; Mighty Orphan Power Anger
        dat    -2858, 2858        ; Agony 2.4b
        dat    -70, 30            ; goofy is a good dad: the missing sign
        dat    -9, 0              ; Imp
        dat    0, 0
        dat    -3001, 2990        ; Big Baby Boy, by its other scrap
        dat    2186, -2196        ; Big Baby Boy
        dat    2917, 3500         ; Triplepoint, or else Spotlight
        dat    -2948, 2948        ; Longshore
        dat    0, 0
        dat    -662, 0            ; Untitled Document (3)
        dat    -7, 0              ; Goliath
        dat    2131, -2146        ; Breakwater and Dockyard
        dat    0, 0
        dat    0, 0
        dat    440, -258          ; Xanatos, or else Carpet Shredder
        dat    0, 0               ; Orion and Rubber Chicken: already close
        dat    1515, -1515        ; One Shot
        dat    0, 0
        dat    0, 0
        dat    0, 0
        dat    147, -156          ; Lecherous Linguini

; False scraps. Read ours and you'll look for us where we aren't.
        dat    300, 7
        dat    1, 12

        end
