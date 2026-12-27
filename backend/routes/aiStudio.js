const router = require('express').Router();
const adminOnly = require('../middleware/adminAuth');
const { fal } = require('@fal-ai/client');

const models = {
  remove: 'fal-ai/birefnet',
  tryon: 'fal-ai/fashn/tryon/v1.6',
  walking: 'fal-ai/kling-video/v2.5-turbo/standard/image-to-video',
  prompt: 'alibaba/wan-3.0/text-to-video'
};

router.use(adminOnly);

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (!process.env.FAL_KEY) {
    return res.status(503).json({
      error: 'FAL_KEY is not configured.'
    });
  }
  next();
});

function validImage(value) {
  return typeof value === 'string' &&
    /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value) &&
    value.length <= 1500000;
}

router.post('/generate', async (req, res) => {
  try {
    const { mode, image, garment, prompt, paid } = req.body || {};
    const model = Object.hasOwn(models, mode) ? models[mode] : null;

    if (!model) {
      return res.status(400).json({ error: 'Invalid AI mode.' });
    }

    if (paid !== true) {
      return res.status(400).json({
        error: 'Confirm generation charges first.'
      });
    }

    const text = String(prompt || '').trim();
    if (text.length > 2000) {
      return res.status(400).json({ error: 'Prompt too long.' });
    }

    let input;

    if (mode === 'remove') {
      if (!validImage(image)) throw new Error('Upload a valid image.');
      input = {
        image_url: image,
        output_format: 'png'
      };
    }

    if (mode === 'tryon') {
      if (!validImage(image) || !validImage(garment)) {
        throw new Error('Upload model and garment images.');
      }
      input = {
        model_image: image,
        garment_image: garment
      };
    }

    if (mode === 'walking') {
      if (!validImage(image)) throw new Error('Upload a model image.');
      input = {
        image_url: image,
        prompt: text || 'Adult fashion model walking naturally on a boutique runway, full body, smooth camera tracking, preserve the outfit.',
        duration: '5',
        enable_safety_checker: true
      };
    }

    if (mode === 'prompt') {
      if (!text) throw new Error('Enter a video prompt.');
      input = {
        prompt: text,
        duration: 5,
        resolution: '720p',
        aspect_ratio: '9:16',
        enable_safety_checker: true
      };
    }

    const job = await fal.queue.submit(model, { input });
    res.json({ requestId: job.request_id });
  } catch (err) {
    console.error('AI submit:', err.message);
    res.status(400).json({
      error: 'Generation could not start. Check inputs, API key and credits.'
    });
  }
});

router.post('/status', async (req, res) => {
  try {
    const { mode, requestId } = req.body || {};
    const model = Object.hasOwn(models, mode) ? models[mode] : null;

    if (!model || typeof requestId !== 'string' ||
        !/^[a-zA-Z0-9-]{1,100}$/.test(requestId)) {
      return res.status(400).json({ error: 'Invalid job.' });
    }

    const job = await fal.queue.status(model, { requestId });

    if (job.status !== 'COMPLETED') {
      return res.json({ status: job.status });
    }

    const result = await fal.queue.result(model, { requestId });
    const data = result.data || {};
    const url = data.video?.url ||
      data.image?.url || data.images?.[0]?.url;

    if (!url) {
      return res.status(502).json({ error: 'No output returned.' });
    }

    res.json({ status: 'COMPLETED', url });
  } catch (err) {
    console.error('AI status:', err.message);
    res.status(502).json({ error: 'AI job failed or is unavailable.' });
  }
});

module.exports = router;
