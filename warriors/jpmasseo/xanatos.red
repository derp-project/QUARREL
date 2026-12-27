;redcode-94nop
;name Xanatos
;author Jonathan and Claude
;strategy A targeted scan followed by a paper. It scans, reads one numbered
;strategy decoy to tell Rubber Chicken from Gargoyle, and bombs that enemy's code. Then,
;strategy whatever it found, it copies itself around the core.
;assert CORESIZE==8000
 org go
base
p dat 0, 0
; Scan for anything, comparing pairs of cells
go
 sne.i p+121, p+312
 seq.i p+503, p+694
 mov.ab #121, p
 sne.i p+885, p+1076
 seq.i p+1267, p+1458
 mov.ab #885, p
 jmn.b f, p
 sne.i p+1649, p+1840
 seq.i p+2031, p+2222
 mov.ab #1649, p
 sne.i p+2413, p+2604
 seq.i p+2795, p+2986
 mov.ab #2413, p
 jmn.b f, p
 sne.i p+3177, p+3368
 seq.i p+3559, p+3750
 mov.ab #3177, p
 sne.i p+3941, p+4132
 seq.i p+4323, p+4514
 mov.ab #3941, p
 jmn.b f, p
 sne.i p+4705, p+4896
 seq.i p+5087, p+5278
 mov.ab #4705, p
 sne.i p+5469, p+5660
 seq.i p+5851, p+6042
 mov.ab #5469, p
 jmn.b f, p
 sne.i p+6233, p+6424
 seq.i p+6615, p+6806
 mov.ab #6233, p
 sne.i p+6997, p+7188
 seq.i p+7379, p+7570
 mov.ab #6997, p
 jmn.b f, p
 jmp boot
; Work out which cell of the group was occupied
nx add.ab #191, p
f jmz.f nx, @p
h mov.i @p, t
 slt.ab #900, t
 jmp ok
 sub.ab #45, p
 jmp h
; Which enemy? Gargoyle's decoys have B below 2A; Rubber Chicken's have it above
ok add.a t, t
 slt.ab t, t
 jmp ga
; Rubber Chicken: bomb the nine-line body, then the first copy it makes
 div.a #2, t
 sub.ab t, p
 add.ab #90, p
 mov.i qb, >p
 mov.i qb, >p
 mov.i qb, >p
 djn.b -3, #3
 add.ab #414, p
 mov.i qb, >p
 mov.i qb, >p
 mov.i qb, >p
 djn.b -3, #3
 jmp boot
; Gargoyle: bomb both imp pumps and the stone
ga div.a #14, t
 sub.ab t, p
 add.ab #2113, p
 mov.i qb, >p
 mov.i qb, >p
 add.ab #706, p
 mov.i qb, >p
 mov.i qb, >p
 add.ab #4749, p
 mov.i qb, >p
 mov.i qb, >p
boot
 spl pa
 dat 0, 0
; Paper: six processes copy six lines, twice per body, dropping bombs between copies
pa spl 1
 mov.i -1, 0
 spl 1
a spl @0, 2179
 mov.i }a, >a
 mov.i m, >5099
 mov.i {a, <q
q jmp @0, >4955
m dat <2667, <5334
qb dat <2667, <5334
t dat 0, 0
 end
