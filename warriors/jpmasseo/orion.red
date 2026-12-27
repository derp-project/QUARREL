;redcode-94nop
;name Orion
;author Jonathan and Claude
;strategy A general hunter with a heavy paper. It scans, walks through the code it finds, and
;strategy bombs the places that code's own fields point to. Then, whatever it found, it launches a
;strategy paper that makes three copies per body and drops two streams of bombs. The paper's layout
;strategy is the same as Rubber Chicken's; the constants are ours.
;assert CORESIZE==8000
 org go
base
p dat 0, 0
t dat 0, 0
junk for 30
 dat 1, 13
 rof
; Scan for anything, comparing pairs of cells
go
 sne.i p+118, p+278
 seq.i p+438, p+598
 mov.ab #118, p
 sne.i p+758, p+918
 seq.i p+1078, p+1238
 mov.ab #758, p
 jmn.b f, p
 sne.i p+1398, p+1558
 seq.i p+1718, p+1878
 mov.ab #1398, p
 sne.i p+2038, p+2198
 seq.i p+2358, p+2518
 mov.ab #2038, p
 jmn.b f, p
 sne.i p+2678, p+2838
 seq.i p+2998, p+3158
 mov.ab #2678, p
 sne.i p+3318, p+3478
 seq.i p+3638, p+3798
 mov.ab #3318, p
 jmn.b f, p
 sne.i p+3958, p+4118
 seq.i p+4278, p+4438
 mov.ab #3958, p
 sne.i p+4598, p+4758
 seq.i p+4918, p+5078
 mov.ab #4598, p
 jmn.b f, p
 sne.i p+5238, p+5398
 seq.i p+5558, p+5718
 mov.ab #5238, p
 sne.i p+5878, p+6038
 seq.i p+6198, p+6358
 mov.ab #5878, p
 jmn.b f, p
 sne.i p+6518, p+6678
 seq.i p+6838, p+6998
 mov.ab #6518, p
 sne.i p+7158, p+7318
 seq.i p+7478, p+7638
 mov.ab #7158, p
 jmn.b f, p
 jmp boot
; Work out which cell of the group was occupied
nx add.ab #160, p
f jmz.f nx, @p
 sub.ab #35, p
; Copy a pointer from the enemy, and bomb where it leads
g mov.b @p, t
 add.b p, t
 mov.i qb, >t
 mov.i qb, >t
 add.ab #5, p
 djn.b g, #22
boot
 spl pa
 dat 0, 0
; Heavy paper: nine processes copy nine lines, three times per body, with bombs in between
pa spl 1
 mov.i -1, 0
 mov.i -1, 0
 mov.i -1, 0
a spl @0, 6116
 mov.i }a, >a
b spl @0, 1465
 mov.i }b, >b
 mov.i m, }3749
 mov.i m, >4507
 mov.i {b, <q
q djn.f @0, >2549
m dat <2667, <5334
qb dat <2667, <5334
 end
