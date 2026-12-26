;redcode-94nop
;name Big Baby Boy
;author Peter G.
;strategy Stone/imp. A 5-instruction stone keeps both of its bomb pointers in the
;strategy A and B fields of its own SPL feeder, so one ADD.F advances two
;strategy barrels at once (0.5c, two widely spaced DAT bombs per loop).
;strategy A parallel boot drops the stone and a continuous 3-point imp pump
;strategy 3000 cells apart; five feeder processes keep the stone ahead of the imps.
;strategy Constants chosen by search: no self-hit for 1835 loops.
;assert CORESIZE==8000

sS    equ 4939              ; bombing step (both barrels)
sD    equ 1000              ; distance between the barrels
sB0   equ 7939              ; first target of the B barrel
SD    equ 2200              ; stone boot distance
PD    equ (SD+3000)         ; pump boot distance
istep equ 2667

boot  spl   1
      mov   -1, 0
      spl   1               ; 6 processes
      mov   <pv, {sv        ; each copies one stone cell...
      mov   <pu, {pv        ; ...and one pump cell
sv    djn   boot+SD+6, #6   ; 5 go to the stone as feeders
pv    jmp   boot+PD+6, bm+1 ; the last one runs the pump

pu    spl   #0, 6           ; imp pump: one new imp per pass
      add.a #istep+1, 1
      jmp   imp-istep-1, 0
imp   mov.i #2, istep
      mov.i #2, istep
      mov.i #2, istep

st    spl   #sB0+sD, sB0    ; feeder; its fields are the two bomb pointers
s1    mov   bm, @st         ; B barrel
s2    mov   bm, *st         ; A barrel
s3    add.f bm, st          ; advance both
s4    djn.f s1, <-1300      ; loop, leaving a decrement trail
bm    dat   #sS, #sS        ; bomb and step

      end   boot
