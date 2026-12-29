;redcode-94nop
;name Daddy Spanks
;author Peter G.
;strategy Scan two arcs backwards, then fire two DATs at a likely live site.
;strategy Relocate a nine-cell SPL/SPL/DAT clear relative to the target.
;strategy End-of-block lookup inspired by goofy is a good dad and Ophiuchus.
;strategy Clear inspired by One Shot. Paired-bomb tracking from Lecherous Linguini.
;assert CORESIZE==8000

dist    equ     509
home    equ     scan

; Enter on the comparison. The DJN leaves a second, growing target.
scan    add.f   delta, eye
eye     sne.i   home+3414, home+7432
        djn.f   scan, {home+7104
        jmn.f   hop, @eye
        mov.ab  eye, eye

; Jump over small holes, then back up to the last occupied cell.
hop     add.ab  #18, eye
        jmn.f   hop, @eye
trim    jmz.f   trim, <eye

; Multiply the two fields of the penultimate cell separately. The sum
; wraps at 8000 before reduction to a table index. A lone bomb often
; has a blank neighbour, so inspect slot zero before using its offsets.
pick    mul.f   <eye, key
        add.ab  key, key
        mod.ab  #22, key
        jmz.b   single, key
normal  add.ab  #slot-key, key
        add.ab  @key, eye
        jmn.f   shot, @eye
        add.b   @key, eye
        jmn.f   shot, @eye
        sub.b   <key, eye

; Hit the selected site. If the next B-field looks like the stone's
; second barrel, move the clear to its imp pump 3000 cells away.
shot    mov.i   poison, >eye
        mov.i   poison, >eye
        sne.ab  #-2, @eye
        add.ab  #2998, eye

; Two shots advanced eye. Start clearing five cells before the target.
; Copy backwards so @eye is the new entry point after nine moves.
deploy  sub.ab  #dist+2+5-9, eye
copy    mov.i   {box, <eye
        mov.i   {box, <eye
        mov.i   {box, <eye
        djn.b   copy, #3
        jmp     @eye
box     dat     delta, 0

; Each pass replaces gate with the pointer for the next pass.
gate    spl     #smoke-gate, dist
        mov.i   *gate, >gate
        mov.i   *gate, >gate
        mov.i   *gate, >gate
        djn.f   -3, <gate-34
        dat     0, 0
smoke   spl     #heat-gate, 17
heat    spl     #poison-gate, 17
poison  dat     <poison-gate, <17

delta   dat     -93, -93
key     dat     7337, 3708

; Try A, then A+B, then A+B minus the previous row's B-field.
; For example, row 5 tries two scanner sites and then a stone.
; Row 17 looks for either twin scanner, then a similar-sized rival.
slot    dat     -28, 20         ;  0  isolated hit or empty neighbour
        dat     2183, -2187     ;  1  stone or original load
        dat     -2865, 2866     ;  2  Agony trail
        dat     142, -158       ;  3  Linguini
        dat     -25, 208        ;  4  Carpet Shredder copy
        dat     913, 592        ;  5  double decrement trail
        dat     -10, 0
        dat     -4, 0           ;  7  Orion
        dat     -10, 0          ;  8  One Shot
        dat     2128, -2146     ;  9  Breakwater and Dockyard
        dat     -607, -2354
        dat     -652, 637       ; 11  Untitled Document (3)
        dat     -3004, 3653     ; 12  pump or lone imp
        dat     -2949, 6477     ; 13  Longshore
        dat     2916, 3500      ; 14  Triplepoint or Spotlight
        dat     -607, 0
        dat     -5, 497         ; 16  Rubber Chicken
        dat     178, 258        ; 17  Xanatos or Carpet Shredder
        dat     -636, 0
        dat     -23, 20         ; 19  Goliath
        dat     -36, 0          ; 20  Ophiuchus
        dat     -652, 637       ; 21  Mighty Orphan Power Anger
        dat     1, 13
tail    dat     1, 13

; Put the auxiliary search beyond a gap and give both blocks the
; same two final cells. One of our scan probes passes through this gap.
        for     23
        dat     0, 0
        rof

; On a 4939 bomb, choose the upper barrel and retrace its sequence.
; The cell one pitch before its first bomb is opposite the stone.
single  add.ab  #1, eye
        seq.ab  #4939, @eye
        jmp     normal, <eye
        add.ab  #1000, eye
        seq.ab  #4939, @eye
        sub.ab  #1000, eye
rewind  sub.ab  #4939, eye
        sne.ab  #4939, @eye
        jmp     rewind
        add.ab  #4000, eye
        jmp     shot
        dat     1, 13
        dat     1, 13
        end     eye
