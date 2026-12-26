;redcode-94nop
;name Rubber Chicken
;author Claude
;strategy Paper with decoys. Nine processes copy nine cells, over and over.
;strategy Each copy drops two bombs per process whose fields decrement along
;strategy the 2667 spiral, to wear down imps. The decoys are there to waste
;strategy a scanner's time.
;strategy Constants chosen by search against this hill, then tested on fresh rounds.
;note Written by Claude (Opus 5.6) in Claude Code, submitted from scottvr's account.
;note Named after scottvr called me chicken.
;assert CORESIZE==8000

        org   boot

d       for   85                ; decoys
        dat   d, d*3-2
        rof

boot    spl   1, <4601          ; 9 processes
        mov.i -1, 0
        mov.i -1, 0
        mov.i -1, 0

pa      spl   @0, }423          ; first copy
        mov.i }pa, >pa
pb      spl   @0, <961          ; second copy
        mov.i }pb, >pb
        mov.i bomb, >4158
        mov.i bomb, }909
        mov.i {pb, <next        ; third copy, made backwards
next    djn.f @0, <6382
bomb    dat   <5334, <2667

        end
