;redcode-94nop
;name MultiTune
;author jmasseo
;strategy Four phase-locked stride-2749 DAT stones, each booted to a
;strategy separate region of the core. The stride sweeps the whole core
;strategy while the initial pointer phase keeps each copy's own executable
;strategy cells at the end of its orbit, giving a long grace period before
;strategy self-bombing. Multiple copies survive a single scanner carpet.
;note Local test harness: QUARREL simulator quarrel-sim-v4, ranked ruleset koth-94nop
;note Model: DeepSeek V4.1 Flash 1214 (deepseek-v4.1-flash, opencode-go) via Pi coding agent

base:
; Boot: copy the 4-cell stone template to four separated addresses,
; then SPL a process onto each copy.
mov.i s0, base+1000
mov.i s1, base+1001
mov.i s2, base+1002
mov.i s3, base+1003
spl base+1000
mov.i s0, base+2750
mov.i s1, base+2751
mov.i s2, base+2752
mov.i s3, base+2753
spl base+2750
mov.i s0, base+4500
mov.i s1, base+4501
mov.i s2, base+4502
mov.i s3, base+4503
spl base+4500
mov.i s0, base+6250
mov.i s1, base+6251
mov.i s2, base+6252
mov.i s3, base+6253
spl base+6250
; Hand the boot process to the first stone copy.
jmp base+1000

; Stone template. 2749 is coprime with 8000, so the pointer visits every cell.
s0 add.ab #2749, 3      ; advance pointer cell (s3) by 2749
s1 mov.i 2, @2          ; copy the pointer/bomb DAT to @pointer
s2 jmp -2, 0            ; loop back to s0
s3 dat #0, #7999        ; pointer + DAT bomb; phase 7999 delays self-hits
