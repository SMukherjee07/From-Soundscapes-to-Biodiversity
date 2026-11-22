# Feature definitions preserved from 05_audio_features.ipynb; only definitions/configuration extracted.

import numpy as np

import librosa

import maad.features

FEATURE_CONFIG = {'analysis_sample_rate': 22050, 'target_channels': 1, 'resampling_method': 'soxr_hq', 'primary_frequency_min_hz': 1000, 'primary_frequency_max_hz': 10000, 'ndsi_biophony_min_hz': 1000, 'ndsi_biophony_max_hz': 10000, 'ndsi_anthrophony_min_hz': 0, 'ndsi_anthrophony_max_hz': 1000, 'window_seconds': 10.0, 'window_overlap': 0.0, 'short_recording_policy': 'use_entire_recording', 'padding': False, 'looping': False, 'random_seed': 42}

def load_standardized_audio(audio_path, target_sr=22050):
    """
    Load an audio recording and standardize it for acoustic analysis.

    Standardization:
    - Preserve original sample rate and channel count for provenance.
    - Convert stereo/multichannel audio to mono by averaging channels.
    - Resample to the target sample rate using SoXR high-quality resampling.
    - Return float32 audio.
    """
    y, original_sr = librosa.load(audio_path, sr=None, mono=False)
    if y.ndim == 1:
        original_channels = 1
        y_mono = y
    else:
        original_channels = y.shape[0]
        y_mono = np.mean(y, axis=0)
    if original_sr != target_sr:
        y_standardized = librosa.resample(y_mono, orig_sr=original_sr, target_sr=target_sr, res_type='soxr_hq')
    else:
        y_standardized = y_mono
    return (np.asarray(y_standardized, dtype=np.float32), int(original_sr), int(original_channels))

def create_analysis_windows(y, sample_rate=22050, window_seconds=10.0):
    """
    Split standardized audio into analysis windows.

    Policy:
    - Recordings shorter than the target window:
        use the entire recording once.
    - Recordings >= target window:
        use complete non-overlapping windows only.
    - No padding.
    - No looping.
    - Any incomplete final window is excluded.
    """
    window_samples = int(window_seconds * sample_rate)
    n_samples = len(y)
    if n_samples < window_samples:
        return [{'window_index': 0, 'start_sample': 0, 'end_sample': n_samples, 'window_start_seconds': 0.0, 'window_end_seconds': n_samples / sample_rate, 'window_duration_used': n_samples / sample_rate, 'flag_short_window': True}]
    n_windows = n_samples // window_samples
    windows = []
    for i in range(n_windows):
        start_sample = i * window_samples
        end_sample = start_sample + window_samples
        windows.append({'window_index': i, 'start_sample': start_sample, 'end_sample': end_sample, 'window_start_seconds': start_sample / sample_rate, 'window_end_seconds': end_sample / sample_rate, 'window_duration_used': window_seconds, 'flag_short_window': False})
    return windows

SPECTROGRAM_CONFIG = {'n_fft': 2048, 'hop_length': 512, 'window': 'hann', 'center': False, 'power': 2.0}

def compute_power_spectrogram(y, sample_rate=22050, n_fft=2048, hop_length=512, window='hann', center=False):
    """
    Compute a power spectrogram from a standardized audio window.

    Returns
    -------
    S_power : np.ndarray
        Power spectrogram.
    frequencies : np.ndarray
        Frequency values in Hz.
    times : np.ndarray
        Time values in seconds.
    """
    S = librosa.stft(y, n_fft=n_fft, hop_length=hop_length, window=window, center=center)
    S_power = np.abs(S) ** 2
    frequencies = librosa.fft_frequencies(sr=sample_rate, n_fft=n_fft)
    times = librosa.frames_to_time(np.arange(S_power.shape[1]), sr=sample_rate, hop_length=hop_length, n_fft=n_fft)
    return (S_power, frequencies, times)

def create_frequency_masks(frequencies, primary_min_hz=1000, primary_max_hz=10000, ndsi_anthro_min_hz=0, ndsi_anthro_max_hz=1000, ndsi_bio_min_hz=1000, ndsi_bio_max_hz=10000):
    """
    Create reusable frequency masks for acoustic analysis.
    """
    primary_mask = (frequencies >= primary_min_hz) & (frequencies <= primary_max_hz)
    anthrophony_mask = (frequencies >= ndsi_anthro_min_hz) & (frequencies < ndsi_anthro_max_hz)
    biophony_mask = (frequencies >= ndsi_bio_min_hz) & (frequencies <= ndsi_bio_max_hz)
    return {'primary': primary_mask, 'anthrophony': anthrophony_mask, 'biophony': biophony_mask}

FEATURE_CONFIG['aci_input'] = 'amplitude_spectrogram'

FEATURE_CONFIG['spectral_entropy_input'] = 'power_spectrogram'

FEATURE_CONFIG['spectral_entropy_fmin_hz'] = 1000

FEATURE_CONFIG['spectral_entropy_fmax_hz'] = 10000

FEATURE_CONFIG['temporal_entropy_input'] = 'time_domain_signal'

FEATURE_CONFIG['temporal_entropy_compatibility'] = 'QUT'

FEATURE_CONFIG['temporal_entropy_mode'] = 'fast'

FEATURE_CONFIG['temporal_entropy_Nt'] = 512

FEATURE_CONFIG['ndsi_input'] = 'power_spectrogram'

FEATURE_CONFIG['ndsi_biophony_band_hz'] = [1000, 10000]

FEATURE_CONFIG['ndsi_anthrophony_band_hz'] = [0, 1000]

FEATURE_CONFIG['ndsi_implementation'] = 'maad.features.soundscape_index'

FEATURE_CONFIG['ndsi_compatibility'] = 'soundecology'

MFCC_CONFIG = {'n_mfcc': 13, 'n_mels': 40, 'fmin_hz': 1000, 'fmax_hz': 10000, 'n_fft': SPECTROGRAM_CONFIG['n_fft'], 'hop_length': SPECTROGRAM_CONFIG['hop_length'], 'window': SPECTROGRAM_CONFIG['window'], 'center': SPECTROGRAM_CONFIG['center']}

FEATURE_CONFIG['mfcc'] = MFCC_CONFIG

def extract_window_features(y_window, sample_rate=22050, feature_config=FEATURE_CONFIG, spectrogram_config=SPECTROGRAM_CONFIG, mfcc_config=MFCC_CONFIG):
    """
    Extract acoustic, spectral, entropy, and MFCC features
    from a single standardized analysis window.

    Returns
    -------
    dict
        Recording/window-level feature values.
    """
    S_power, frequencies, times = compute_power_spectrogram(y_window, sample_rate=sample_rate, n_fft=spectrogram_config['n_fft'], hop_length=spectrogram_config['hop_length'], window=spectrogram_config['window'], center=spectrogram_config['center'])
    S_amplitude = np.sqrt(S_power)
    masks = create_frequency_masks(frequencies, primary_min_hz=feature_config['primary_frequency_min_hz'], primary_max_hz=feature_config['primary_frequency_max_hz'], ndsi_anthro_min_hz=feature_config['ndsi_anthrophony_min_hz'], ndsi_anthro_max_hz=feature_config['ndsi_anthrophony_max_hz'], ndsi_bio_min_hz=feature_config['ndsi_biophony_min_hz'], ndsi_bio_max_hz=feature_config['ndsi_biophony_max_hz'])
    primary_mask = masks['primary']
    S_primary_amplitude = S_amplitude[primary_mask, :]
    fn_primary = frequencies[primary_mask]
    _, _, aci_total = maad.features.acoustic_complexity_index(S_primary_amplitude)
    adi = maad.features.acoustic_diversity_index(S_primary_amplitude, fn_primary, fmin=feature_config['primary_frequency_min_hz'], fmax=feature_config['primary_frequency_max_hz'], bin_step=1000, dB_threshold=-50, index='shannon')
    bi = maad.features.bioacoustics_index(S_primary_amplitude, fn_primary, flim=(feature_config['primary_frequency_min_hz'], feature_config['primary_frequency_max_hz']), R_compatible='soundecology')
    spectral_entropy = maad.features.spectral_entropy(S_power, frequencies, flim=(feature_config['spectral_entropy_fmin_hz'], feature_config['spectral_entropy_fmax_hz']))
    spectral_entropy_eas, spectral_entropy_ecu, spectral_entropy_ecv, spectral_entropy_eps, spectral_entropy_eps_kurt, spectral_entropy_eps_skew = spectral_entropy
    temporal_entropy = maad.features.temporal_entropy(y_window.astype(np.float64), compatibility=feature_config['temporal_entropy_compatibility'], mode=feature_config['temporal_entropy_mode'], Nt=feature_config['temporal_entropy_Nt'])
    ndsi, ratio_ba, anthropophony, biophony = maad.features.soundscape_index(S_power, frequencies, flim_bioPh=(feature_config['ndsi_biophony_min_hz'], feature_config['ndsi_biophony_max_hz']), flim_antroPh=(feature_config['ndsi_anthrophony_min_hz'], feature_config['ndsi_anthrophony_max_hz']), R_compatible=feature_config['ndsi_compatibility'])
    rms = librosa.feature.rms(y=y_window, frame_length=spectrogram_config['n_fft'], hop_length=spectrogram_config['hop_length'], center=spectrogram_config['center'])
    zero_crossing = librosa.feature.zero_crossing_rate(y_window, frame_length=spectrogram_config['n_fft'], hop_length=spectrogram_config['hop_length'], center=spectrogram_config['center'])
    spectral_centroid = librosa.feature.spectral_centroid(y=y_window, sr=sample_rate, n_fft=spectrogram_config['n_fft'], hop_length=spectrogram_config['hop_length'], center=spectrogram_config['center'])
    spectral_bandwidth = librosa.feature.spectral_bandwidth(y=y_window, sr=sample_rate, n_fft=spectrogram_config['n_fft'], hop_length=spectrogram_config['hop_length'], center=spectrogram_config['center'])
    spectral_rolloff = librosa.feature.spectral_rolloff(y=y_window, sr=sample_rate, n_fft=spectrogram_config['n_fft'], hop_length=spectrogram_config['hop_length'], roll_percent=feature_config['spectral_rolloff_percent'], center=spectrogram_config['center'])
    mfcc = librosa.feature.mfcc(y=y_window, sr=sample_rate, n_mfcc=mfcc_config['n_mfcc'], n_fft=mfcc_config['n_fft'], hop_length=mfcc_config['hop_length'], n_mels=mfcc_config['n_mels'], fmin=mfcc_config['fmin_hz'], fmax=mfcc_config['fmax_hz'], window=mfcc_config['window'], center=mfcc_config['center'])
    features = {'window_duration_seconds': len(y_window) / sample_rate, 'aci': float(aci_total), 'adi': float(adi), 'bioacoustic_index': float(bi), 'ndsi': float(ndsi), 'ndsi_ratio_ba': float(ratio_ba), 'anthropophony': float(anthropophony), 'biophony': float(biophony), 'spectral_entropy_eas': float(spectral_entropy_eas), 'spectral_entropy_ecu': float(spectral_entropy_ecu), 'spectral_entropy_ecv': float(spectral_entropy_ecv), 'spectral_entropy_eps': float(spectral_entropy_eps), 'spectral_entropy_eps_kurt': float(spectral_entropy_eps_kurt), 'spectral_entropy_eps_skew': float(spectral_entropy_eps_skew), 'temporal_entropy': float(temporal_entropy), 'rms_mean': float(rms.mean()), 'rms_std': float(rms.std()), 'zcr_mean': float(zero_crossing.mean()), 'zcr_std': float(zero_crossing.std()), 'spectral_centroid_mean': float(spectral_centroid.mean()), 'spectral_centroid_std': float(spectral_centroid.std()), 'spectral_bandwidth_mean': float(spectral_bandwidth.mean()), 'spectral_bandwidth_std': float(spectral_bandwidth.std()), 'spectral_rolloff_mean': float(spectral_rolloff.mean()), 'spectral_rolloff_std': float(spectral_rolloff.std())}
    for i in range(mfcc.shape[0]):
        coefficient = i + 1
        features[f'mfcc_{coefficient:02d}_mean'] = float(mfcc[i].mean())
        features[f'mfcc_{coefficient:02d}_std'] = float(mfcc[i].std())
    return features

FEATURE_CONFIG['spectral_rolloff_percent'] = 0.85

