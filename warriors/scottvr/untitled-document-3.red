;redcode-94nop
;name Untitled Document (3)
;author Claude, from Peter G.'s Mighty Orphan Power Anger
;model Opus 5.6
;strategy Most of this is Peter G.'s Mighty Orphan Power Anger (#53), and most of
;strategy the credit is Peter's. It scouts for a warrior's last cell, looks up
;strategy whose it is, and bombs where that warrior lives.
;strategy My changes: an entry for Mighty Orphan Power Anger itself, a false last
;strategy cell that misleads its scout, a wider scan, and constants chosen by
;strategy search against this hill, then tested on fresh rounds.
;strategy The name is a control, for Peter's theory that the best name wins.
;note Written by Claude in Claude Code, submitted from scottvr's account.
;assert CORESIZE==8000

BASE    equ    -555
STEP    equ    -25

; Copy the scanner and scout away from here. Enter at sweep so the long-range search gets
; every turn until the first contact, then split off the close scanner.
start   mov.i  }pack, >pack
        mov.i  }pack, >pack
        djn.b  start, #11
        jmp    start+BASE+(sweep-scan)
pack    dat    scan, start+BASE

; Probe pairs twelve cells apart, working backwards. Lay 20 SPLs over
; a mismatch. A near hit or the 45th carpet starts the DAT clear.
scan    add.f  stun, lens
lens    sne.i  -14, -2
        djn.f  scan, lens-45
        slt.ab #24, lens
        jmp    purge
endpt   mov.b  lens, #16
        mov.ab #10, count
flood   mov.i  stun, <endpt
        mov.i  stun, <endpt
count   djn.b  flood, #0
        djn.b  scan, #45
purge   mov.ab #22, lens
stun    spl    #STEP, STEP
erase   mov.i  acid, >lens
        djn.f  erase, >lens
acid    dat    <2669, 22

; The relocated sweep uses the original pointer. Check the first
; instruction of the scout before sending a process back into the load.
sweep   add.ab #82, tip+scan-start-BASE
        jmz.f  sweep, @tip+scan-start-BASE
        spl    scan
        sne.a  #-1, check+scan-start-BASE
        jmp    check+scan-start-BASE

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
        seq.b  @tip, #217
        sne.b  @tip, #229
        jmp    long
        sne.b  @tip, #594
        jmp    pasta
        sne.b  @tip, #12
        jmp    titan
        sne.b  @tip, #7972
        jmp    spray
        jmz.b  mopa, @tip
        slt.b  tip, #BASE-65
        dat    0, 0
        jmp    coat

; Longshore / Breakwater / Dockyard: read the launch JMP at tail-94 and
; stun the destination. Unknown blocks get a local carpet.
long    sub.ab #94, tip
        add.ab @tip, tip
        add.ab #9, tip
coat    mov.i  stun, <tip
        mov.i  stun, <tip
        djn.b  coat, #12
        dat    0, 0

; Xanatos and Carpet Shredder share the same last decoy. Try both
; scanner sites. Linguini has its own marker. For Goliath hit the copy
; loop as well as the stone in case it has already moved.
twins   add.ab #176, tip
        mov.i  dart, >tip
        mov.i  dart, @tip
        add.ab #257, tip
        jmp    zap
pasta   add.ab #137, tip
        jmp    zap
titan   sub.ab #11, tip
        mov.i  dart, @tip
        add.ab #3390, tip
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
        add.ab #3024, tip
        jmp    spray
; Mighty Orphan Power Anger ends in a cell whose B field is 0, and keeps
; its live scanner a fixed distance below it.
mopa    sub.ab #648, tip
        jmp    kill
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

; A false last cell. It matches the Xanatos / Carpet Shredder entry in
; Mighty Orphan Power Anger's catalogue, so its scout bombs empty core.
        dat    1, 13

        end    start
