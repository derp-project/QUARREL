;redcode-94nop
;name Paper Shredder
;author Jonathan and Claude
;strategy Shredder with a second plan. It scans the core once. If it finds something, that is
;strategy usually a long warrior or one with decoys, so it bombs it and starts Shredder's sweeper: SPL
;strategy passes to choke the enemy, then DAT passes. If it finds nothing, the enemy is probably
;strategy a small scanner that would catch the sweeper, so it becomes a paper instead.
;assert CORESIZE==8000
 org go
base
p dat 0, 0
 dat 0, 0
junk for 56
 dat 1, 13
 rof
go
; Scan: compare two cells at a time, stepping through the core. The JMZ is taken only when the
; loop ran out without finding anything.
sc add.f in, pp
pp sne.i 53, 3923
 djn.b sc, #38
 jmz.b pa, -1
; Work out which of the two cells was occupied, and spread bombs from there
 jmn.f hh, @pp
 mov.ab pp, pp
hh sub.ab #8, pp
h mov.i qb, >pp
 add.ab #4, pp
 djn.b h, #22
 jmp boot
in dat 95, 95
; Copy the sweeper away from here and start it with three processes
boot
 mov.i cc+0, base+913
 mov.i cc+1, base+914
 mov.i cc+2, base+915
 mov.i cc+3, base+916
 mov.i cc+4, base+917
 mov.i cc+5, base+918
 mov.i cc+6, base+919
 mov.i cc+7, base+920
 spl base+914
 spl base+914
 spl base+914
 dat 0, 0
; Paper: six processes copy six lines, twice per body, dropping bombs between copies
pa spl 1
 mov.i -1, 0
 spl 1
a spl @0, 4600
 mov.i }a, >a
 mov.i m, >3753
 mov.i {a, <q
q jmp @0, >4955
m dat <2667, <5334
; Sweeper. Its first cell is the target pointer, and also points to the bomb in use. When a pass
; comes round and overwrites that cell with the bomb, the bomb's own fields start the next pass:
; SPL, SPL, then DAT again and again.
cc
 dat 5, 45
 spl #0, <-25
 mov.i *-2, >-2
 mov.i *-3, >-3
 djn.f -2, >-4
 spl #6, 45
 spl #7, 45
 dat $7, 45
qb dat <2667, <5334
 end
