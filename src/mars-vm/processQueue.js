const INITIAL_SLOTS = 16; // A power of two, so positions wrap with a bit mask.

/**
 * A warrior's processes, next to run first. Every turn takes one from the front and puts it at the
 * back, which is slow on an array that holds thousands, so this is a ring buffer.
 */
export class ProcessQueue {
  constructor(values) {
    this.slots = new Int32Array(INITIAL_SLOTS);
    this.head = 0;
    this.length = 0;
    for (const value of values) this.push(value);
  }

  push(value) {
    if (this.length === this.slots.length) this.grow();
    this.slots[(this.head + this.length) & (this.slots.length - 1)] = value;
    this.length += 1;
  }

  /** Takes the next process. The queue must not be empty. */
  shift() {
    const value = this.slots[this.head];
    this.head = (this.head + 1) & (this.slots.length - 1);
    this.length -= 1;
    return value;
  }

  grow() {
    const slots = new Int32Array(this.slots.length * 2);
    slots.set(this.toArray());
    this.slots = slots;
    this.head = 0;
  }

  toArray() {
    const { slots, head, length } = this;
    return Array.from({ length }, (_, index) => slots[(head + index) & (slots.length - 1)]);
  }
}
