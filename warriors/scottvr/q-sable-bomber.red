;kill gatekeeper
;redcode-94
;name Q-Sable Bomber
;author CoreWar Assistant
;strategy Quickscan -> Boot -> Inline-Bombing Sable B-Scanner
;assert CORESIZE == 8000

ORG     qscan

; --- Constants ---
STEP    EQU     3044            ; Mod-4 step size optimal for 8000 core
BDIST   EQU     2650            ; Boot offset away from Q-scan footprint
QSTEP   EQU     400             ; Spacing for Quickscan checks

; =====================================================================
; 1. QUICKSCAN (Cycle 0 fast check for large enemies/decoys)
; =====================================================================
qscan   sne.i   qptr + QSTEP*1, qptr + QSTEP*2
        seq.i   qptr + QSTEP*3, qptr + QSTEP*4
        jmp     qhit,   0

        sne.i   qptr + QSTEP*5, qptr + QSTEP*6
        seq.i   qptr + QSTEP*7, qptr + QSTEP*8
        jmp     qhit2,  0

        jmp     boot,   0       ; Nothing found early, proceed to boot

; Quickscan attack routines (finds which of the 4 cells wasn't zero)
qhit    add.ab  #QSTEP*1, qptr
        jmz.f   qbomb,  @qptr
        add.ab  #QSTEP*1, qptr
        jmz.f   qbomb,  @qptr
        add.ab  #QSTEP*1, qptr
        jmz.f   qbomb,  @qptr
        add.ab  #QSTEP*1, qptr
        jmp     qbomb,  0

qhit2   add.ab  #QSTEP*5, qptr
        jmz.f   qbomb,  @qptr
        add.ab  #QSTEP*1, qptr
        jmz.f   qbomb,  @qptr
        add.ab  #QSTEP*1, qptr
        jmz.f   qbomb,  @qptr
        add.ab  #QSTEP*1, qptr

; Carpet bomb the detected Q-scan target before booting
qbomb   mov.i   qdat,   >qptr
        djn.b   qbomb,  #6
        jmp     boot,   0

qptr    dat.f   0,      0
qdat    dat.f   0,      0

; =====================================================================
; 2. BOOT ROUTINE (Moves engine away & erases pointers)
; =====================================================================
boot    mov.i   clear,  BDIST + 6
        mov.i   gate,   BDIST + 5
        mov.i   carpet, BDIST + 4
        mov.i   attack, BDIST + 3
        mov.i   loop+2, BDIST + 2
        mov.i   loop+1, BDIST + 1
        mov.i   loop,   BDIST

        spl     BDIST,  0       ; Launch booted scanner
        mov.i   qdat,   boot    ; Wipe boot entry to hide trail
        dat.f   0,      0       ; Terminate original process

; =====================================================================
; 3. BOOTED SABLE B-SCANNER + INLINE BOMBER
; =====================================================================
loop    add.ab  #STEP,  @attack ; Advance scan/bomb pointer by STEP
        mov.i   clear,  *attack ; Inline Bomb: Drop zero-B DAT at target
        jmz.b   loop,   @attack ; Sable Scan: Check if target B-field != 0

; --- Stun & Clear Attack Phase (Triggered on non-zero B-field) ---
attack  mov.i   carpet, @STEP   ; Pointer holds current target in B-field
carpet  spl     #0,     0       ; Stun carpet instruction
        mov.i   clear,  >attack ; Wipe forward with DAT
        djn.f   -1,     >attack ; Fast 2-line clear loop

gate    dat.f   -10,    15      ; Clear offset bounds
clear   dat.f   0,      0       ; Zero-B bomb (invisible to jmz.b!)
