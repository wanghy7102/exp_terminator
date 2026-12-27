# Input

Use keyboard with a code-to-action map. Route transitions into the event loop, then update InputManager in a handler. Consume taps once per tick. Keep continuous input separate from fresh intent. Clear buffered presses on suspend, screen change and shutdown. Verify aliases, chords, focus loss and repeated keydown across restart. Match pointer coordinates to the displayed canvas for touch games.
