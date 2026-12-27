;redcode-94nop
;name Lecherous Linguini
;author Peter G.
;strategy Boot an Agony-style pair scanner with an 18-cell SPL carpet and a D-clear.
;strategy A second process finds a block's far edge and stuns the last few instructions.
;strategy Extend Pan Fried Bandana Man's trail scout for Agony and Big Baby Boy.
;strategy Also follow Big Baby Boy's paired bombs back to the stone and imp pump.
;assert CORESIZE==8000

DIST     equ    240
STRIDE   equ    -16
HOP      equ    8
STONE    equ    1296
PUMP     equ    3000
AGONY    equ    -2867
BARREL   equ    1000
PITCH    equ    4939

; Copy the sixteen cells from advance through salt, then erase the pointers.
; The parent stays behind to scout while the child starts beyond the decoys.
boot     mov.i  }load, >load
         for    15
         mov.i  }load, >load
         rof
         spl    boot+DIST
         mov.i  zero, load
         jmp    probe
zero     dat    0, 0
load     dat    advance, boot+DIST

; Start just behind the original load. The two probes are eight cells apart.
; A difference near our own code or the 45th carpet ends the scan.
advance  add.f  ink, eye
eye      sne.i  -DIST-14, -DIST-6
         djn.f  advance, eye-45
         slt.ab #28, eye
         jmp    finish
cup      mov.b  eye, #0
         mov.ab #9, left
pour     mov.i  ink, <cup
         mov.i  ink, <cup
left     djn.b  pour, #0
         djn.b  advance, #45

; Reuse the scan pointer for the clear. When salt lands on eye, its B-field
; starts the next pass beyond the active loop.
finish   mov.ab #22, eye
ink      spl    #STRIDE, STRIDE
clear    mov.i  salt, >eye
         djn.f  clear, >eye
salt     dat    <2667, 22

; The scout samples backwards. A B-field of -1 suggests a DJN trail.
; Save A before walking back up the trail to the first blank B-field.
probe    sub.ab #55, rod
         jmz.b  probe, @rod
         seq.ab #-1, @rod
         jmp    other
         mov.ab @rod, kind
edge     add.ab #HOP, rod
         jmn.b  edge, @rod
kind     jmz.b  scanner, #0

; DJN.F changes both fields. Allow for a hop of uncertainty when sweeping
; first the stone, then the pump 3000 cells farther on.
         add.ab #STONE+7, rod
strike   mov.i  dart, <rod
         djn.b  strike, #HOP+7
         add.ab #PUMP+HOP+8, rod
chop     mov.i  dart, <rod
         djn.b  chop, #HOP+12
dart     dat    <2667, <5334

; DJN.B leaves A zero. Agony's scanner is behind the trail head.
scanner  add.ab #AGONY+10, rod
drop     mov.i  dart, <rod
         djn.b  drop, #HOP+11
rod      dat    0, boot-67-rod

; For ordinary contacts outside the launch area, walk to a gap and lay
; a short carpet backwards. This can catch a paper behind its decoys.
other    sne.ab #PITCH, @rod
         jmp    bearing
         slt.ab #350, rod
         dat    0, 0
look     add.ab #8, rod
         jmn.f  look, @rod
coat     mov.i  glue, <rod
         mov.i  glue, <rod
         djn.b  coat, #8
         dat    0, 0
glue     spl    #0, 0

; A 4939 bomb offers a second route to the stone. Pick the higher barrel
; of the pair, retreat five pitches at a time, then bracket the first bomb.
; Its offset is +939, so one pitch earlier is -4000 from the stone.
bearing  add.ab #BARREL, rod
         seq.ab #PITCH, @rod
         sub.ab #BARREL, rod
wide     sub.ab #5*PITCH, rod
         sne.ab #PITCH, @rod
         jmp    wide
narrow   add.ab #PITCH, rod
         seq.ab #PITCH, @rod
         jmp    narrow
prior    sub.ab #PITCH, rod
         sne.ab #PITCH, @rod
         jmp    prior
         add.ab #4000+7, rod
         jmp    strike

d        for    19
         dat    d+5, d*31+5
         rof
         end    boot
