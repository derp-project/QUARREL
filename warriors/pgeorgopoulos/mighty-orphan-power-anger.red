;redcode-94nop
;name Mighty Orphan Power Anger
;author Peter G.
;strategy Scout the end of a decoy block and turn a launch jump against its owner.
;strategy Parallel Agony-style scanner and D-clear descended from Lecherous Linguini.
;strategy Follow Agony and Big Baby Boy trails as in Pan Fried Bandana Man.
;assert CORESIZE==8000

BASE    equ    -555
STEP    equ    -16

; Copy scan through stop. Enter at sweep so the long-range search gets
; every turn until the first contact, then split off the close scanner.
start   mov.i  }pack, >pack
        mov.i  }pack, >pack
        djn.b  start, #11
        jmp    start+BASE+(sweep-scan)
pack    dat    scan, start+BASE

; Probe pairs eight cells apart, working backwards. Lay 18 SPLs over
; a mismatch. A near hit or the 45th carpet starts the DAT clear.
scan    add.f  stun, lens
lens    sne.i  -10, -2
        djn.f  scan, lens-45
        slt.ab #28, lens
        jmp    purge
endpt   mov.b  lens, #0
        mov.ab #9, count
flood   mov.i  stun, <endpt
        mov.i  stun, <endpt
count   djn.b  flood, #0
        djn.b  scan, #45
purge   mov.ab #22, lens
stun    spl    #STEP, STEP
erase   mov.i  acid, >lens
        djn.f  erase, >lens
acid    dat    <2667, 22

; The relocated sweep uses the original pointer. Check the first
; instruction of the scout before sending a process back into the load.
sweep   add.ab #70, tip+scan-start-BASE
        jmz.f  sweep, @tip+scan-start-BASE
        spl    scan
        sne.a  #-1, check+scan-start-BASE
        jmp    check+scan-start-BASE
stop    dat    0, 0

; Follow a trail or paired bombs directly. Otherwise hop through the
; block, then walk back from the gap to read the last occupied cell.
check   sne.ab #-1, @tip
        jmp    trail
        sne.ab #4939, @tip
        jmp    barrels
span    add.ab #10, tip
        jmn.f  span, @tip
trim    jmz.f  trim, <tip
        sne.b  @tip, #13
        jmp    twins
        sne.b  @tip, #208
        jmp    short
        seq.b  @tip, #217
        sne.b  @tip, #229
        jmp    long
        sne.b  @tip, #594
        jmp    pasta
        sne.b  @tip, #12
        jmp    titan
        sne.b  @tip, #7972
        jmp    spray
        slt.b  tip, #BASE-65
        dat    0, 0
        jmp    coat

; Spotlight / Triplepoint and Longshore / Breakwater / Dockyard leave
; different amounts of padding. Read the launch JMP at tail-90 or
; tail-94 and stun the destination. Unknown blocks get a local carpet.
short   add.ab #4, tip
long    sub.ab #94, tip
        add.ab @tip, tip
        add.ab #9, tip
coat    mov.i  stun, <tip
        mov.i  stun, <tip
        djn.b  coat, #8
        dat    0, 0

; Xanatos and Carpet Shredder share the same last decoy. Try both
; scanner sites. Linguini has its own marker. For Goliath hit the copy
; loop as well as the stone in case it has already moved.
twins   add.ab #176, tip
        mov.i  dart, >tip
        mov.i  dart, @tip
        add.ab #257, tip
        jmp    zap
pasta   add.ab #141, tip
        jmp    zap
titan   sub.ab #11, tip
        mov.i  dart, @tip
        add.ab #3450, tip
zap     mov.i  dart, >tip
        mov.i  dart, >tip
        djn.b  zap, #4
dart    dat    <2667, <5334
tip     dat    0, start+33-tip

; Agony decrements B alone. Big Baby Boy decrements both fields
; and leaves its imp pump 3000 cells past the stone.
trail   mov.ab @tip, who
walk    add.ab #8, tip
        jmn.b  walk, @tip
who     jmz.b  agony, #0
        add.ab #1303, tip
kill    mov.i  dart, <tip
        djn.b  kill, #15
        add.ab #3016, tip
        jmp    spray
agony   sub.ab #2857, tip
spray   mov.i  dart, <tip
        djn.b  spray, #20
        dat    0, 0

; Linguini's alternative route to the stone. Find the higher barrel
; of the pair and bracket the start of the 4939-step sequence.
barrels add.ab #1000, tip
        seq.ab #4939, @tip
        sub.ab #1000, tip
stride  sub.ab #5*4939, tip
        sne.ab #4939, @tip
        jmp    stride
seek    add.ab #4939, tip
        seq.ab #4939, @tip
        jmp    seek
back    sub.ab #4939, tip
        sne.ab #4939, @tip
        jmp    back
        add.ab #4007, tip
        jmp    kill

        end    start
