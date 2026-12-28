;redcode-94nop
;kill Gargoyle
;name Goliath
;author Jonathan and Claude
;strategy Scans once and bombs what it finds, then moves its stone 3,459 cells away from the decoys.
;strategy The stone drops 300 bombs there, then clears the core with DAT bombs.
;assert CORESIZE==8000
 org go
base
junk for 60
 dat 1, 13
 rof
go
; Opening scan: bomb whatever it finds
sc add.f in, pp
pp sne.i 104, 3974
 djn.b sc, #48
 jmz.b no, -1
 jmn.f hh, @pp
 mov.ab pp, pp
hh sub.ab #10, pp
h mov.i bA, >pp
 add.ab #7, pp
 djn.b h, #48
no nop 0, 0
 jmp cA
in dat 75, 75
; The stone. This cell holds the copy pointers
cA nop 0, 3459
; Drop two bombs a loop
lA mov.i bA, *pA
 mov.i bA, @pA
 add.f sA, pA
dA djn.b lA, #1
; Bombs dropped: move again, or finish with the clear
eA djn.b 2, #2
 jmp zA
 mov.ab #150, dA
 add.f kA, cA
; Copy the stone to its next place and jump there
yA mov.i {cA, <cA
 jmn.a yA, cA
 jmp @cA
pA dat 8534, 3734
sA dat 1775, 1775
bA dat <1, <2
kA dat 21, 21
; DAT clear
zA mov.ab #12, pA
 spl #0, <-60
 mov.i gA, >pA
 djn.f -1, >pA
gA dat <2667, 12
 end
