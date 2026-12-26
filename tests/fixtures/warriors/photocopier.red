;redcode-94nop
;name Photocopier
;author QUARREL
;strategy Paper: copies itself elsewhere, starts the copy, and does it again.
;strategy Written for QUARREL's tests to cover EQU, END, comments and SPL queues.
;assert CORESIZE==8000

HOP     equ     (2*1000+345)

warrior                         ; a label on its own line
ptr     dat     #0,       #0
start   mov.ab  #last+1-ptr, ptr ; cells to copy, including this pointer
        spl     1,        <-200
copy    mov.i   <ptr,     <dst
        jmn.b   copy,     ptr
        spl     @dst,     <-300 ; the copy's pointer cell; one process is lost there
        add.ab  #1,       dst
        spl     @dst,     }HOP
        add.ab  #HOP,     dst
        jmp     start,    {-400
dst     dat     #0,       #HOP
last    dat.f   <2667,    <2*2667

        end     start
