;redcode-94nop
;name Daddy Issues
;author Mary and Calloway
;strategy Feed Daddy Spanks row 8, then serve two DATs at the new address.
;strategy Guard the awkward starts. If nobody shows up, clear the core.
;assert CORESIZE == 8000

        org     start
trap    equ     base-426

; The last two cells are bait. (9 * 3708 mod 8000) mod 22 = 8.
; Row 8 fires at 98 - 10 = 88. The clear starts at 88 - 5 - 509.
base    dat     0, 9
        for     9
        dat     0, 9
        rof

; Go to the spare loop if the opening DJN can damage the main one.
; Two probes distinguish a close opponent from a lone decrement.
start   jmn.f   spare, base+960
        jmz.f   behind, base+108
        jmn.f   close, base+120
behind  jmn.f   rear, base-419

; An enemy DJN at the far end can change the bait. In that narrow
; band, hit the scanner directly, one cell per turn.
        jmz.f   wait, base+1003
        jmz.f   wait, base+1010
        jmn.f   wait, base+978
        jmn.f   wait, base+993
idx     for     16
        mov.i   base, base+995+idx
        rof
        jmp     wait

; With adjacent loads, hit the scanner at our right edge.
close   mov.ab  #base+100-ptr, ptr
wipe    mov.i   base, >ptr
        jmp     wipe

; If the enemy loaded across the landing zone, sweep it early.
rear    jmn.f   wait, base-451
        jmn.f   wait, base-466
        mov.ab  #base-450-ptr, ptr
sweep   mov.i   base, >ptr
        djn.b   sweep, #36

; Watch for the exact SPL. The enemy copies it last.
wait    seq.i   gate, trap
        djn.b   wait, #110
        mov.i   base, trap
        mov.i   base, trap+1
        jmp     rush
ptr     dat     0, 1
gate    spl     #6, 509

; A forward clear for opponents who never take the bait.
post    dat     0, base+105-post
bomb    dat     <2667, base+105-post
rush    spl     #0, 1
        mov.i   bomb, >post
        mov.i   bomb, >post
        djn.f   -2, <post-10

        for     65-CURLINE
        dat     0, 9
        rof

spare   jmn.f   serve, trap
        djn.b   spare, #220
serve   mov.i   base, trap
        mov.i   base, trap+1
        jmp     rush

        for     100-CURLINE
        dat     0, 9
        rof
        end
