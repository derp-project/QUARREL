;redcode-94nop
;kill Xanatos
;name Xanatos
;author Jonathan and Claude
;strategy Carpet Clear with six scan passes instead of one. Each pass looks between the cells the
;strategy earlier ones checked. It buries up to ten finds in SPL 0, then clears the core with DAT bombs.
;assert CORESIZE==8000
 org go
; Copy the program away from the decoys, then start the copy
go mov.i }ld, >ld
 mov.i }ld, >ld
 djn.b go, #13
 jmp ld+240+1
ld dat 1, 240+1
; Scan loop: compare pairs of cells
ad add.f st, ey
ey sne.i 258, 293
nx djn.b ad, #82
 jmz.b nf, nx
; Found something: bury it, working backwards, then go on scanning
 mov.b ey, cp
 mov.ab #34, lf
po mov.i bo, <cp
 mov.i bo, <cp
lf djn.b po, #34
hc djn.b nx, #10
 jmp en
; Pass finished: shift the scan and go round again, or start the DAT clear
nf djn.b a2, #6
en nop 0, 0
 mov.ab #29, ey
 spl #0, <-60
c1 mov.i cb, >ey
 djn.f c1, >ey
; Next pass
a2 add.f of, ey
 mov.ab #82, nx
 jmp ad
of dat -7360, -7360
; Scan step, carpet pointer, carpet bomb, clear bomb
st dat 90, 90
cp dat 0, 0
bo spl #0, <2667
cb dat <2667, 29
junk for 40
 dat 1, 13
 rof
 end
