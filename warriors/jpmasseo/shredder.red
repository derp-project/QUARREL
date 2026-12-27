;redcode-94nop
;name Shredder
;author Jonathan and Claude
;strategy A paper killer. It scans once and bombs whatever it finds, to hit a paper while it has
;strategy only a copy or two. Then it moves away and sweeps the whole core: two passes of SPL #
;strategy to choke every copy with useless processes, then DAT passes that kill them.
;assert CORESIZE==8000
 org go
base
p dat 0, 0
 dat 0, 0
; Scan for anything, comparing pairs of cells
go
 sne.i p+151, p+365
 seq.i p+579, p+793
 mov.ab #151, p
 sne.i p+1007, p+1221
 seq.i p+1435, p+1649
 mov.ab #1007, p
 jmn.b f, p
 sne.i p+1863, p+2077
 seq.i p+2291, p+2505
 mov.ab #1863, p
 sne.i p+2719, p+2933
 seq.i p+3147, p+3361
 mov.ab #2719, p
 jmn.b f, p
 sne.i p+3575, p+3789
 seq.i p+4003, p+4217
 mov.ab #3575, p
 sne.i p+4431, p+4645
 seq.i p+4859, p+5073
 mov.ab #4431, p
 jmn.b f, p
 sne.i p+5287, p+5501
 seq.i p+5715, p+5929
 mov.ab #5287, p
 sne.i p+6143, p+6357
 seq.i p+6571, p+6785
 mov.ab #6143, p
 jmn.b f, p
 sne.i p+6999, p+7213
 seq.i p+7427, p+7641
 mov.ab #6999, p
 jmn.b f, p
 jmp boot
; Work out which cell of the group was occupied, and spread bombs from there
nx add.ab #214, p
f jmz.f nx, @p
 sub.ab #8, p
h mov.i qb, >p
 add.ab #4, p
 djn.b h, #29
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
 dat <7, 45
qb dat <2667, <5334
 end
