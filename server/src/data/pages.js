const pages = [
    {
        slug: 'activities',
        title: 'Деятельность',
        content: JSON.stringify({
            blocks: [
                {
                    id: 'sunday-school',
                    title: 'Воскресная школа',
                    text: 'При храме действует воскресная школа для детей и взрослых. Занятия проходят по воскресеньям после Литургии.',
                    // Временная заглушка: реального фото блока пока нет
                    image: '/hram.jpg'
                }
            ]
        }),
        image: null
    }
];

module.exports = { pages };
