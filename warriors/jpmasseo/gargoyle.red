;redcode-94nop
;name Gargoyle
;author Jonathan and Claude
;strategy A stone launched with imps, tuned against Rubber Chicken. The stone's stride is a
;strategy multiple of 8, so its bombs keep to one cell in eight and always miss the stone.
;strategy Two pumps feed seven-point imp spirals. Everything boots away from the decoys.
;assert CORESIZE==8000
 org go
base
; Decoys, to waste a scanner's time
junk for 45
 dat junk*7+1, junk*13+2
 rof
go
; Copy both imp pumps and the stone away from here, and start them.
boot
 mov.i im+0, base+2112
 mov.i im+1, base+2113
 mov.i im+2, base+2114
 mov.i im+3, base+2115
 mov.i im+4, base+2116
 mov.i im+5, base+2117
 mov.i im+6, base+2118
 mov.i im+7, base+2119
 mov.i im+8, base+2120
 mov.i im+9, base+2121
 spl base+2112
 mov.i im+0, base+2820
 mov.i im+1, base+2821
 mov.i im+2, base+2822
 mov.i im+3, base+2823
 mov.i im+4, base+2824
 mov.i im+5, base+2825
 mov.i im+6, base+2826
 mov.i im+7, base+2827
 mov.i im+8, base+2828
 mov.i im+9, base+2829
 spl base+2820
 mov.i st+0, base+7571
 mov.i st+1, base+7572
 mov.i st+2, base+7573
 mov.i st+3, base+7574
 mov.i st+4, base+7575
 mov.i st+5, base+7576
 spl base+7571
 spl base+7571
 spl base+7571
 spl base+7571
 spl base+7571
 spl base+7571
 spl base+7571
 spl base+7571
 spl base+7571
 spl base+7571
 dat 0, 0
; Stone: SPL #0 feeds it processes; the next-to-last line is the bomb pointer.
st
 spl #0, <5782
 mov.i 4, @3
 add.ab #968, 2
 djn.f -2, <7028
 dat 0, 4114
 dat <2667, <5334
; Imp pump, copied twice: each pass launches one more imp around the spiral.
im
 spl #0, 0
 add.a #1144, 1
 jmp -1143
 mov.i #1, 1143
 mov.i #1, 1143
 mov.i #1, 1143
 mov.i #1, 1143
 mov.i #1, 1143
 mov.i #1, 1143
 mov.i #1, 1143
 end
