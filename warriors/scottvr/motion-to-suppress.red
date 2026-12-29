;redcode-94nop
;name Motion to Suppress
;author Mary and Calloway
;strategy just re-introducing mk-ultravr's warrior to see how it fares
;strategy A head-to-head counter for Shredder. Predict its opening scan,
;strategy launch from the safe end, then follow its trail back to the sweeper.
;assert CORESIZE == 8000

        org     start

; The last 28 probes. Shredder scans at 151 + 214*k. For each probe,
; check offset 51 minus the probe distance for Shredder's code.
; A hit suggests our front end is in the line of fire. Use the rear.
base    sne.i   base-1812, base-2026
        seq.i   base-2240, base-2454
        jmp     rear
        sne.i   base-2668, base-2882
        seq.i   base-3096, base-3310
        jmp     rear
        sne.i   base-3524, base-3738
        seq.i   base-3952, base-4166
        jmp     rear
        sne.i   base-4380, base-4594
        seq.i   base-4808, base-5022
        jmp     rear
        sne.i   base-5236, base-5450
        seq.i   base-5664, base-5878
        jmp     rear
        sne.i   base-6092, base-6306
        seq.i   base-6520, base-6734
        jmp     rear
        sne.i   base-6948, base-7162
        seq.i   base-7376, base-7590
        jmp     rear

; Stay home if Shredder or its new sweeper threatens the landing site.
        sne.i   base+149,  base+199
        seq.i   base+249,  base+299
        jmp     waitA
        sne.i   base+349,  base+1154
        seq.i   base+1204, base+1180
        jmp     waitA

; Move just the ten-instruction hunter. Only one copy will run.
front   mov.i   waitA,   base+1170
        mov.i   waitA+1, base+1171
        mov.i   waitA+2, base+1172
        mov.i   waitA+3, base+1173
        mov.i   waitA+4, base+1174
        mov.i   waitA+5, base+1175
        mov.i   waitA+6, base+1176
        mov.i   waitA+7, base+1177
        mov.i   waitA+8, base+1178
        mov.i   waitA+9, base+1179
launch  jmp     base+1170

; Give the trail time to form. Shredder occupies offsets 0 through 7
; and starts sweeping at 45. A 36-cell step can land in the gap.
; Walk backward to a blank, then cover the preceding 45 cells with DAT.
waitA   djn.b   waitA, #130
huntA   sub.ab  #36, ptrA
        jmz.f   huntA, @ptrA
edgeA   sub.ab  #36, ptrA
        jmn.f   edgeA, @ptrA
        mov.ab  #45, leftA
wipeA   mov.i   ptrA, <ptrA
leftA   djn.b   wipeA, #0
        jmp     huntA
ptrA    dat     0, 0

; Keep these 16 cells blank. The spacing protects the two launchers.
        dat     0, 0
        dat     0, 0
        dat     0, 0
        dat     0, 0
        dat     0, 0
        dat     0, 0
        dat     0, 0
        dat     0, 0
        dat     0, 0
        dat     0, 0
        dat     0, 0
        dat     0, 0
        dat     0, 0
        dat     0, 0
        dat     0, 0
        dat     0, 0

; Entry point. Check for a close landing, then the first 8 probes.
start   seq.i   base-889,  base-839
        jmp     nearby
        sne.i   base-100,  base-314
        seq.i   base-528,  base-742
        jmp     rear
        sne.i   base-956,  base-1170
        seq.i   base-1384, base-1598
        jmp     rear
        jmp     base

; If the sweeper is about to land on us, skip the search. Launch
; straight into wipeA and clear our old position from +134 to -52.
nearby  mov.ab  #-1044, ptrA
        mov.ab  #187, leftA
        add.a   #6, launch
        jmp     front

; Independent rear launcher and hunter for the exposed starts.
rear    mov.i   waitB,   base+1170
        mov.i   waitB+1, base+1171
        mov.i   waitB+2, base+1172
        mov.i   waitB+3, base+1173
        mov.i   waitB+4, base+1174
        mov.i   waitB+5, base+1175
        mov.i   waitB+6, base+1176
        mov.i   waitB+7, base+1177
        mov.i   waitB+8, base+1178
        mov.i   waitB+9, base+1179
        jmp     base+1170

waitB   djn.b   waitB, #130
huntB   sub.ab  #36, ptrB
        jmz.f   huntB, @ptrB
edgeB   sub.ab  #36, ptrB
        jmn.f   edgeB, @ptrB
        mov.ab  #45, leftB
wipeB   mov.i   ptrB, <ptrB
leftB   djn.b   wipeB, #0
        jmp     huntB
ptrB    dat     0, 0
        end
