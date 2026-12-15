/**
 * Contextual engineering reference. All quantities match calculator.mjs and
 * buffer.mjs. Examples are illustrative planning values, not measured specs.
 * Keep this catalog synchronized with production equations and units.
 */
const input = (title, description, examples) => ({title, description, examples});
const output = (title, description, equation, symbols) => ({title, description, equation, symbols});

export const INPUT_HELP = Object.freeze({
    w: input('Image width (px)', 'Number of stored pixel columns in each frame. Use the cropped image width if transmitting only a region of interest.', '256 or 512 for small chips; 1024 for square imagery; 1920 for Full HD; 3840 for UHD.'),
    h: input('Image height (px)', 'Number of stored pixel rows in each frame. Width × height gives the total pixels per frame.', '256, 512, 1024, 1080 (Full HD), 2160 (UHD).'),
    b: input('Stored bits per pixel', 'Actual bits used to store one pixel, including all packed channels. This may differ from the sensor ADC resolution. For 12-bit samples stored in 16-bit words, select 16.', '8-bit grayscale; 12-bit tightly packed scientific imagery; 16-bit containers; 24-bit RGB (8 bits per channel); 32-bit packed pixels.'),
    fps: input('Frame rate (Hz)', 'Images acquired per second by each camera. 1 Hz = one frame per second. Higher rates increase generated data proportionally.', '1–5 Hz for slow sampling, 10–15 Hz for intermediate sampling, 24–30 Hz for video, 60 Hz for higher temporal sampling.'),
    d: input('Capture duration (s)', 'Length of a single recorded clip per camera. Independent of continuous recording hours and the allowed transfer interval. Fractional frame counts round up per camera.', '1 s for a short burst, 10 s for a clip, 60 s for a minute.'),
    c: input('Compression ratio (:1)', 'Raw size divided by compressed size. A value of 3 means one-third of the raw bytes. This is an assumption, not a codec or quality guarantee.', '1:1 uncompressed; 2:1 or 3:1 planning examples; 10:1, 50:1 or 100:1 illustrative lossy ratios. Measure actual compression and verify pixel fidelity.'),
    t: input('Transfer deadline (s)', 'Time allowed to transmit the completed clip. The clip model does not overlap acquisition and transmission.', '10 s for a short turnaround; 60 s for one minute; 300 s for five minutes.'),
    l: input('Link capacity (Mbps)', 'Sustained aggregate wire throughput allocated to all cameras, not advertised peak link speed. If using measured application-payload throughput, set overhead appropriately to avoid counting it twice.', '1, 10, 25, 100 or 1000 Mbps are illustrative link budgets; actual throughput depends on the link.'),
    o: input('Extra link overhead (%)', 'Additional transmitted bytes as a percentage of compressed payload. 15% means 115 bytes on the wire per 100 payload bytes. Excludes recording-storage overhead.', '0% if no additional overhead is modeled; 5%, 15% or 25% as planning allowances. Actual overhead depends on the protocol and packet sizes.'),
    cameras: input('Identical cameras', 'Number of simultaneous cameras with identical width, height, bit depth, frame rate and compression settings sharing the specified aggregate link.', '1 for a single imager, 2 for a pair, 4 or 8 for larger identical arrays.'),
    hours: input('Continuous recording (hours)', 'Duration of continuous acquisition used for storage and buffering. Independent of the short clip capture duration.', '0.5 h, 1 h, 8 h (one shift), 24 h (one day).'),
    outage: input('Initial link outage (s)', 'Time from start of recording until the link becomes available. The model assumes it stays available thereafter. An outage may extend past the recording period.', '0 s for an uninterrupted link; 60 s for one minute; 600 s or 3600 s for longer interruptions.'),
    capacity: input('Buffer capacity (GB)', 'Usable compressed-payload storage available for unsent imagery. Use usable capacity after reserving space for other data. Decimal GB, not GiB.', '32, 64, 128, 256 or 1000 GB are illustrative capacities.'),
    cameraPreset: input('Camera / image-format preset', 'Sets width, height and stored bits per pixel only. Other inputs stay unchanged. Generic formats are not certified camera modes.', 'VGA 640 × 480, HD 1280 × 720, Full HD 1920 × 1080, 1K/2K square or 4K.'),
    compressionPreset: input('Compression preset', 'Sets the numerical raw-to-compressed ratio; does not actually encode images or select a codec.', '1:1, 2:1, 3:1, 10:1, 50:1 and 100:1; custom ratios may be entered directly.'),
    chartAxis: input('Vary input', 'Independent variable swept across a predefined set of sample values, including your current setting. All other settings remain fixed.', 'Compression, frame rate, camera count, width or recording hours. Width varies independently of height.'),
    chartMetric: input('Measure output', 'Dependent variable recalculated for each sample of the selected input. The same engineering equations as the calculator are used.', 'Required clip bandwidth, continuous link rate, transfer time or compressed recording storage.'),
    profileName: input('Configuration name', 'A label for the current camera and link inputs saved on this device. Saving the same name replaces that profile. Buffer settings are included in JSON export, not named profiles.', 'For example: Camera A, 4K test, or Low bandwidth. Up to 80 characters.'),
    savedProfile: input('Saved configuration', 'Choose a locally saved configuration, then load or delete it. Loading restores its camera and link settings.', 'Any profile you have saved or imported.'),
    compareProfile: input('Saved comparison configuration', 'Choose a saved configuration to compare with current inputs. Neither configuration is changed by comparison.', 'Any saved profile, such as a low-rate or high-resolution alternative.'),
    importConfig: input('Import configuration file', 'Load a versioned JSON export from Imagery Calc. Restores active inputs and buffer settings, and merges saved profiles. Matching names are replaced.', 'A previously exported imagery-configurations.json file, up to 1 MB; use trusted files.')
});

const dims = 'W = width (px); H = height (px); B = stored bits/pixel; F = frames/s; N = cameras.';
const raw = 'R = raw generation (Mbps); C = compression ratio; O = overhead (%); L = link capacity (Mbps).';
const buffer = 'A = R ÷ C ÷ 8000 (GB/s); S = L ÷ (1 + O/100) ÷ 8000 (GB/s); T = recording hours × 3600 (s); U = min(outage seconds, T).';
export const OUTPUT_HELP = Object.freeze({
    frames: output('Total frames', 'Total whole frames captured across all identical cameras.', 'Total frames = N × ceil(F × D)', 'N = cameras; F = frames/s; D = clip duration (s). ceil rounds up to the next integer.'),
    framesPerCamera: output('Frames per camera', 'Whole frames captured by one camera during the clip.', 'Frames per camera = ceil(F × D)', 'F = frames/s; D = clip duration (s); ceil rounds up.'),
    raw: output('Raw generation (Mbps)', 'Uncompressed nominal aggregate data production rate, before compression and link overhead.', 'R = W × H × B × F × N ÷ 1,000,000', dims + ' One Mbps = 1,000,000 bits/s.'),
    mb: output('Raw clip volume (MB)', 'Uncompressed size of the captured clip across all cameras; uses rounded whole-frame count.', 'Raw MB = W × H × B × N × ceil(F × D) ÷ 8,000,000', dims + ' D = clip seconds; 8 bits = 1 byte; 1 MB = 1,000,000 bytes.'),
    compressed: output('Compressed clip (MB)', 'Estimated compressed payload size, excluding transport overhead.', 'Compressed MB = Raw MB ÷ C', 'C = raw-to-compressed ratio. Raw MB uses the whole-frame count.'),
    wire: output('Transfer volume (MB)', 'Total bytes to transmit, including additional link overhead.', 'Wire MB = Compressed MB × (1 + O/100)', 'O = extra link overhead (% of compressed payload).'),
    required: output('Required link (Mbps)', 'Sustained aggregate throughput needed to transmit the completed clip before its deadline.', 'Required Mbps = Wire MB × 8 ÷ t', 'Wire MB = compressed clip size including overhead; t = transfer deadline (s); 8 converts bytes to bits.'),
    seconds: output('Transfer time (s)', 'Time to send the completed clip over the available constant aggregate link.', 'Transfer seconds = Wire MB × 8 ÷ L', 'Wire MB = compressed clip size including overhead; L = link capacity (Mbps). No overlap with acquisition.'),
    streamMbps: output('Continuous link rate (Mbps)', 'Nominal sustained wire rate needed to keep up with continuous acquisition.', 'Continuous Mbps = R ÷ C × (1 + O/100)', raw + ' Unlike clip bandwidth, this uses nominal frame rate rather than rounded clip frames.'),
    storageRawGB: output('Uncompressed recording storage (GB)', 'Whole-frame recording storage across all cameras before compression, excluding transport overhead.', 'Raw GB = W × H × B × N × ceil(F × hours × 3600) ÷ 8,000,000,000', dims + ' hours = recording duration; 1 GB = 1,000,000,000 bytes.'),
    storageGB: output('Compressed recording storage (GB)', 'Estimated compressed payload storage, excluding transport and filesystem overhead.', 'Compressed GB = Raw GB ÷ C', 'Raw GB = uncompressed recording storage; C = compression ratio.'),
    storageTB: output('Compressed recording storage (TB)', 'Same compressed storage expressed in decimal terabytes.', 'Compressed TB = Compressed GB ÷ 1000', '1 TB = 1000 GB (decimal, not TiB).'),
    peak: output('Peak buffer occupancy (GB)', 'Largest unconstrained compressed-payload backlog during recording; compares against usable buffer capacity.', 'Q₀ = A × U\nQend = max(0, Q₀ + (A − S) × (T − U))\nQpeak = max(Q₀, Qend)', buffer + ' Q₀ is backlog at the end of the initial outage or recording, whichever occurs first.'),
    end: output('End buffer occupancy (GB)', 'Compressed payload remaining unsent when recording ends. The buffer cannot become negative.', 'Qend = max(0, A × U + (A − S) × (T − U))', buffer),
    drain: output('Post-recording drain (h)', 'Additional time to send the remaining backlog after recording stops, including any remaining initial outage.', 'If Qend > 0: drain h = [max(0, outage − T) + Qend ÷ S] ÷ 3600\nOtherwise: drain h = 0', buffer + ' Qend = remaining backlog (GB); outage in seconds.'),
    arrival: output('Payload generation (Mbps)', 'Compressed payload production rate before transport overhead. This is the rate entering the buffer.', 'Payload Mbps = R ÷ C', raw),
    service: output('Effective link (Mbps)', 'Payload throughput after allowing for link overhead; available after the initial outage.', 'Effective payload Mbps = L ÷ (1 + O/100)', raw),
    status: output('Link and deadline status', 'Two independent feasibility tests. Equality meets the relevant constraint.', 'Clip fits if Required Mbps ≤ L\nStream fits if Continuous Mbps ≤ L', 'L = available aggregate wire throughput (Mbps).'),
    bufferStatus: output('Buffer capacity status', 'Flags whether unconstrained peak backlog is greater than usable payload storage. Does not simulate lost data.', 'Overflow if Qpeak > capacity; otherwise sufficient.', 'Qpeak and capacity in decimal GB.'),
    chart: output('Sensitivity chart', 'Each row recalculates the selected output at its displayed input value while holding the other inputs fixed. The current setting is marked with an asterisk.', 'y(x) = selected output calculated with input x\nBar width (%) = 100 × y ÷ max(y across sweep)', 'All bars use a common zero baseline. If all outputs are zero, bar widths are zero.')
});

/** Shared, nonmodal help panel: stays open for reading until dismissed or replaced. */
export function createHelp(doc) {
    const panel = doc.getElementById('helpPanel');
    const title = doc.getElementById('helpTitle');
    const body = doc.getElementById('helpBody');
    let active = null;
    let suppressFocus = false;

    function close(returnFocus = false) {
        const previous = active;
        if (previous) previous.setAttribute('aria-expanded', 'false');
        active = null;
        panel.hidden = true;
        if (returnFocus && previous) {
            suppressFocus = true;
            previous.focus?.();
            suppressFocus = false;
        }
    }
    function show(button, key, note) {
        const entry = INPUT_HELP[key] || OUTPUT_HELP[key];
        if (!entry) throw new Error('Missing help entry: ' + key);
        if (active && active !== button) active.setAttribute('aria-expanded', 'false');
        active = button;
        button.setAttribute('aria-expanded', 'true');
        title.textContent = entry.title;
        body.replaceChildren();
        for (const [heading, value] of [['', entry.description], ['Common examples', entry.examples], ['Equation', entry.equation], ['Variables and units', entry.symbols], ['Context', note]]) {
            if (!value) continue;
            const p = doc.createElement('p');
            p.className = heading === 'Equation' ? 'help-equation' : '';
            p.textContent = heading ? heading + ': ' + value : value;
            body.append(p);
        }
        const rect = button.getBoundingClientRect?.();
        panel.classList.toggle?.('help-top', Boolean(rect && rect.top > (doc.defaultView?.innerHeight || 0) / 2));
        panel.hidden = false;
    }
    function bind(button, key, label, note = '') {
        button.type = 'button';
        button.className = 'info-button';
        button.textContent = 'i';
        button.setAttribute('aria-label', 'Information: ' + label);
        button.setAttribute('aria-controls', 'helpPanel');
        button.setAttribute('aria-expanded', 'false');
        button.setAttribute('data-help-key', key);
        button.addEventListener('pointerenter', event => {
            if (event.pointerType === 'mouse') show(button, key, note);
        });
        button.addEventListener('focus', () => {
            if (!suppressFocus) show(button, key, note);
        });
        button.addEventListener('click', () => show(button, key, note));
        return button;
    }
    doc.getElementById('closeHelp').addEventListener('click', () => close(true));
    doc.addEventListener('keydown', event => {
        if (event.key === 'Escape' && active) close(true);
    });
    doc.addEventListener('click', event => {
        if (active && !event.target.closest?.('#helpPanel, .info-button')) close();
    });
    return {
        bind, close,
        button: (key, label, note) => bind(doc.createElement('button'), key, label, note)
    };
}
