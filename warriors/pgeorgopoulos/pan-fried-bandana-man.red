;redcode-94nop
;name Pan Fried Bandana Man
;author Peter G.
;strategy Two scouts follow DJN trails back to the scanner or the stone and imp pump.
;strategy Two carpet replicators copy 32 cells apiece and drop pairs of anti-imp bombs.
;strategy Counted-copy skeleton after John Metcalf's Borg; code and constants are my own.
;assert CORESIZE==8000

LEN      equ 32
BS       equ 549
PROBES   equ 101
HOP      equ 13
REACH    equ 33

; Distances from each opponent's DJN pointer, measured in the 8000-cell core.
SCANOFF  equ -2867
PUMPOFF  equ 4296
GAP      equ 3000

start    spl    hunt
         spl    hunt2
         jmp    seeds

; Look for a decremented B-field. Save the A-field before walking up the
; trail in HOP-cell strides. Allow for overshooting the end by up to HOP.
hunt     add.ab #-108, ptr
         sne.ab #-1, @ptr
         jmp    found
         djn    hunt, #PROBES
         dat    0, 0
found    mov.ab @ptr, kind
edge     add.ab #HOP, ptr
         jmn.b  edge, @ptr
kind     jmz.b  scanhit, #0       ; DJN.B leaves A zero, DJN.F changes both
         add.ab #PUMPOFF+REACH, ptr
wipe     mov    shot, <ptr        ; sweep through the imps and their pump
         djn    wipe, #REACH+HOP+1
         add.ab #-GAP+HOP+6, ptr  ; then turn on the stone
         jmp    strike
scanhit  add.ab #SCANOFF+8, ptr
strike   mov    shot, <ptr
         djn    strike, #HOP+5
shot     dat    <2667, <5334
ptr      dat    0, -600

; A different starting point and stride, with independent counters and bomb.
hunt2    add.ab #-90, ptr2
         sne.ab #-1, @ptr2
         jmp    found2
         djn    hunt2, #PROBES
         dat    0, 0
found2   mov.ab @ptr2, kind2
edge2    add.ab #HOP, ptr2
         jmn.b  edge2, @ptr2
kind2    jmz.b  scanhit2, #0
         add.ab #PUMPOFF+REACH, ptr2
wipe2    mov    shot2, <ptr2
         djn    wipe2, #REACH+HOP+1
         add.ab #-GAP+HOP+6, ptr2
         jmp    strike2
scanhit2 add.ab #SCANOFF+8, ptr2
strike2  mov    shot2, <ptr2
         djn    strike2, #HOP+5
shot2    dat    <2667, <5334
ptr2     dat    0, 6700

; Each seed copies backwards, including 23 cells of padding. The second
; seed uses the empty core after the load. JMZ checks the copied counter.
seeds    spl    top1
         jmp    top
top1     mov    #LEN, #0
lp1      mov    <top1, <dst1
         mov    bm1, @bp1
         add    #BS, bp1
         mov    bm1, >bp1
         jmn    lp1, top1
bp1      spl    top1, -993
dst1     jmz    @0, -697
bm1      dat    <2667, <5334
         for    LEN-9
         dat    0, 0
         rof

top      mov    #LEN, #0
lp       mov    <top, <dst
         mov    bm, @bp
         add    #BS, bp
         mov    bm, >bp
         jmn    lp, top
bp       spl    top, -365
dst      jmz    @0, -415
bm       dat    <2667, <5334
         end    start
