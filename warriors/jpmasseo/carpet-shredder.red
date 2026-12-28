;redcode-94nop
;kill paper-shredder
;name Carpet Shredder
;author Jonathan and Claude
;strategy Opens like Agony: a small loop compares pairs of cells and buries what it finds under
;strategy 98 cells of SPL 0. It does that up to four times, then starts Shredder's sweeper.
;assert CORESIZE==8000
 org go
; Copy the program away from the decoys, then jump to the copy
go mov.i }ld, >ld
 mov.i }ld, >ld
 djn.b go, #14
 jmp ld+500+1
ld dat 1, 500+1
; Scan loop: compare pairs of cells
ad add.f st, ey
ey sne.i 110, 147
nx djn.b ad, #91
 jmz.b nf, nx
; Found something: bury it, working backwards, then go on scanning
 mov.b ey, cp
 add.ab #9, cp
 mov.ab #49, lf
po mov.i bo, <cp
 mov.i bo, <cp
lf djn.b po, #49
hc djn.b nx, #4
; Scan finished: Shredder's sweeper
nf nop 0, 0
 spl sw+1
 spl sw+1
 jmp sw+1
sw dat 6, 83
 spl #0, <-25
 mov.i *-2, >-2
 mov.i *-3, >-3
 mov.i *-4, >-4
 djn.f -3, >-5
 spl #7, 83
 spl #8, 83
 dat <8, 83
; Scan step, carpet pointer, carpet bomb
st dat 80, 80
cp dat 0, 0
bo spl #0, <2667
junk for 40
 dat 1, 13
 rof
 end
