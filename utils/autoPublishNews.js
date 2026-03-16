const cron = require('node-cron');
const News = require('../models/News');
const { emitToAdmins } = require('../routes/news'); 

// Run every minute
cron.schedule('* * * * *', async () => {
  const now = new Date();
  
  const toPublish = await News.find({
    isPublished: false,
    scheduledAt: { $lte: now }, 
  });

  for (const news of toPublish) {
    news.isPublished = true;
    news.publishedAt = now;
    news.scheduledAt = null; // clear schedule
    await news.save();

    // Optional: notify admins via socket
    emitToAdmins('news:published', { id: news._id, title: news.nepali.title });
    
    console.log(`Auto-published: ${news.nepali.title}`);
  }
});

console.log('Auto-publishing cron job started');