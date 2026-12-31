;redcode-94nop
;name Hostile Witness
;author Mary and Calloway
;strategy Scan two lanes without leaving a trail. Check the witness's
;strategy last cell, follow displaced code and keep Daddy Issues on watch.
;strategy Adapted from Peter G.'s Daddy Spanks, including its relocated
;strategy One Shot clear and barrel tracking from Lecherous Linguini.
;strategy With thanks to the authors of goofy, Ophiuchus and One Shot.
;assert CORESIZE == 8000
        org     eye
trap    equ     stepper-426
reach   equ     600

; Compare two cells per pass. The third turn also checks our trap.
stepper add.f   stride, eye
eye     sne.i   stepper-13, stepper-98
        jmz.f   stepper, trap
        jmn.f   serve, trap
        jmn.f   select, @eye
        mov.ab  eye, eye
select  slt.ab  #99, eye
        jmp     stepper

; Hop over small gaps. Walk back to the last occupied cell.
walk    add.ab  #19, eye
        jmn.f   walk, @eye
        jmz.f   0, <eye
        sne.ab  #13, @eye
        jmp     shared
        sne.ab  #4939, @eye
        jmp     pair

; A zero A-field can mean a decrement trail or a Menhir bomb.
; The latter carries its own displacement back to the throwing loop.
        jmn.a   hash, @eye
        slt.b   @eye, #7750
        jmp     tracks
        sub.b   @eye, eye
        sub.ab  #2, eye
        jmp     fire

; Use both fields of the last cell. Try offset A, then A+B if empty.
hash    mul.f   @eye, index
        add.ab  index, index
        mod.ab  #21, index
        add.ab  #list-index, index
        add.ab  @index, eye
        jmn.f   fire, @eye
        add.b   @index, eye

; Double tap. Check for the second barrel before moving the clear.
fire    mov.i   dart, >eye
        mov.i   dart, >eye
        sne.ab  #-2, @eye
        add.ab  #2998, eye

; Copy backwards in three passes, placing the gate 600 cells
; behind the start of the sweep.
deploy  sub.ab  #reach-2, eye
copy    mov.i   {rack, <eye
        mov.i   {rack, <eye
        mov.i   {rack, <eye
        djn.b   copy, #3
        jmp     @eye
rack    dat     stride, 0
silk    spl     #6, reach
        mov.i   *silk, >silk
        mov.i   *silk, >silk
        mov.i   *silk, >silk
        djn.f   -3, <silk-40
        dat     0, 3
        spl     #7, 19
        spl     #8, 19
dart    dat     <8, <19
stride  dat     -171, -171
index   dat     3640, 3888

; Rows are annotated with QUARREL submission numbers.
list    dat     -7, 0 ; local
        dat     5609, -5615 ; 73
        dat     142, -148 ; 39
        dat     -2, -4 ; 72
        dat     -17, 11 ; 33
        dat     -7, 0 ; local
        dat     -8, 2 ; 26
        dat     -37, 31 ; 61
        dat     -9, 3 ; 18
        dat     -3002, 2998 ; imp
        dat     -29, 23 ; 59
        dat     -653, 647 ; 53
        dat     -7, 0 ; local
        dat     896, -902 ; daddy
        dat     5554, -5560 ; 75
        dat     6392, -6398 ; 74
        dat     -24, 18 ; 43
        dat     -7, 0 ; local
        dat     -7, 0 ; local
        dat     -10, 4 ; 44
        dat     5867, -5873 ; 71

; Several decoys end in 13. Probe three likely launch sites before
; falling back to the Daddy Issues trap.
shared  sub.ab  #653, eye
        jmn.f   fire, @eye
        add.ab  #829, eye
        jmn.f   fire, @eye
        add.ab  #261, eye
        jmn.f   fire, @eye
watch   jmz.f   watch, trap
serve   mov.i   dart, trap
        mov.i   dart, trap+1
        jmp     serve

; Probe from the end of a trail for Agony, a scanner or a stone.
tracks  sub.ab  #2866, eye
        jmn.f   fire, @eye
        add.ab  #3779, eye
        jmn.f   fire, @eye
        add.ab  #591, eye
        jmn.f   fire, @eye
        sub.ab  #208, eye
        jmp     fire

; Find the upper stream of paired bombs and follow it backwards.
pair    add.ab  #1000, eye
        seq.ab  #4939, @eye
        sub.ab  #1000, eye
back    sub.ab  #4939, eye
        sne.ab  #4939, @eye
        jmp     back
        add.ab  #4001, eye
        jmp     fire

; The penultimate DAT steers Daddy Spanks to row 8. Keep it here.
        for     100-CURLINE
        dat     0, 9
        rof
        end
