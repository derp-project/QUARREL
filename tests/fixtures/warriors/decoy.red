;redcode-94nop
;name Decoy
;author QUARREL
;strategy Drops bombs from behind a wall of junk that gives scanners something to chew.
;strategy Exactly 100 instructions once expanded, the ranked limit.
;assert CORESIZE==8000

STEP    equ     3044

boot    spl     #0,       <-20
loop    mov.i   bomb,     @aim
        add.ab  #STEP,    aim
        djn.f   loop,     <4000
aim     dat     #0,       #STEP
bomb    dat     <1,       <-1

wall for 94
        dat.f   wall,     2*wall
        rof

        end     boot
