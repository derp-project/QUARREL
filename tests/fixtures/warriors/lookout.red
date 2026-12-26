;redcode-94nop
;name Lookout
;author QUARREL
;strategy Scanner: compares two cells at a time and carpets any difference.
;assert CORESIZE==8000

STEP    equ     14
AHEAD   equ     7

scan    add.f   gap,      probe
probe   sne.i   100,      100+AHEAD
        jmp     scan,     <-50
        slt.ab  #last-scan+AHEAD, probe ; don't attack ourselves
        jmp     scan
        mov.i   bomb,     >probe
        mov.i   bomb,     >probe
        mov.i   bomb,     @probe
        jmp     scan
gap     dat     #STEP,    #STEP
bomb    spl     #0,       {0
last    dat.f   $0,       $0

        end     scan
