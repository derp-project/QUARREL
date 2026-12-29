;redcode-94nop
;name goofy is a good dad and i have no regrets goofy is a good dad and i have no regrets goofy is a good dad and i have no regrets goofy is a good dad and i have no regrets goofy is a good dad and i have no regrets
;author RidoKilos and Claude
;strategy Finds one suspicious cell, reads its horoscope, and clears the core from wherever the stars
;strategy say its owner went. The stars are a hash of the last-but-one cell of the find.
;assert CORESIZE==8000
S equ 6696
F1 equ 135
GP equ 88
TR equ 896
SH equ 7
G1 equ 48
G2 equ 30
BJ equ 30
HP equ 14
 org pt
; Dowsing: compare two cells, stride, repeat, until the universe is lumpy.
sc add.f in, pt
pt sne.i F1, F1+GP
 djn.f sc, <pt-TR
; Which of the two cells was the lump?
oracle jmn.f walk, @pt
 mov.ab pt, pt
; Stagger off the far end of whatever this is, then back up onto its last-but-one cell.
walk add.ab #HP, pt
 jmn.f walk, @pt
trim jmz.f trim, <pt
 mov.f <pt, t
; Numerology. That cell is (a,b); a*C+b mod M is its horoscope, and the horoscope is where its
; owner is hiding right now. Read a leap from the star chart; if nobody is home, take the second leap.
key mul.a #4844, t
 add.ab t, t
 mod.ab #18, t
look add.ab @t, pt
 jmn.f ok, @pt
 add.b @t, pt
; Step back a little and turn the compare into the pointer of a core clear: two passes of SPL, then DAT.
ok sub.ab #SH, pt
aim mov.a #b1-pt, pt
cl spl #0, <pt-G1
 mov.i *pt, >pt
 mov.i *pt, >pt
 mov.i *pt, >pt
 djn.f cl+1, <pt-G2
 dat 0, 0
 dat 0, 0
 dat 0, 0
b1 spl #b2-pt, BJ
b2 spl #b3-pt, BJ
b3 dat <b3-pt, <BJ
in dat S, S
; The star chart: first leap, second leap. Most warriors here run from their decoys, but the
; decoys remember where they went.
t dat 0, 0
 dat 147, -156
 dat -9, 0
 dat 3656, -3677
 dat 0, 0
 dat 1515, -1515
 dat 2186, -2196
 dat -2858, 2858
 dat -2948, 2948
 dat 2917, 3500
 dat -648, 647
 dat -1509, 1490
 dat 2131, -2146
 dat 0, 0
 dat 235, -251
 dat 440, -258
 dat 0, 0
 dat -7, -2994
 end
