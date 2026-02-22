import 'package:flutter/material.dart';

void main() {
  runApp(HardwareTrackerApp());
}

class HardwareTrackerApp extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Hardware Tracker',
      theme: ThemeData.dark().copyWith(
        primaryColor: Colors.deepPurple,
        colorScheme: ColorScheme.dark(
          primary: Colors.deepPurple,
          secondary: Colors.amber,
        ),
      ),
      home: HomeScreen(),
    );
  }
}

class HomeScreen extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Hardware Tracker'),
        actions: [
          IconButton(
            icon: Icon(Icons.nightlight_round),
            onPressed: () {}, // Dark Mode Toggle (Platzhalter)
          ),
        ],
      ),
      body: HardwareTracker(),
      floatingActionButton: FloatingActionButton(
        onPressed: () {
          showDialog(
            context: context,
            builder: (context) => AddComponentDialog(),
          );
        },
        child: Icon(Icons.add),
        tooltip: 'Komponente hinzufügen',
      ),
      drawer: Drawer(
        child: ListView(
          padding: EdgeInsets.zero,
          children: [
            DrawerHeader(
              decoration: BoxDecoration(color: Colors.deepPurple),
              child: Text('Menü', style: TextStyle(color: Colors.white, fontSize: 24)),
            ),
            ListTile(
              leading: Icon(Icons.memory),
              title: Text('Hardware-Tracker'),
              onTap: () {
                Navigator.pop(context);
              },
            ),
            ListTile(
              leading: Icon(Icons.trending_up),
              title: Text('Upgrade-Beratung & Benchmarks'),
              onTap: () {
                Navigator.pop(context);
                Navigator.push(
                  context,
                  MaterialPageRoute(builder: (context) => UpgradeAdviceScreen()),
                );
              },
            ),
            ListTile(
              leading: Icon(Icons.emoji_events),
              title: Text('Badges & Community'),
              onTap: () {
                Navigator.pop(context);
                Navigator.push(
                  context,
                  MaterialPageRoute(builder: (context) => CommunityScreen()),
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}

class HardwareTracker extends StatefulWidget {
  @override
  _HardwareTrackerState createState() => _HardwareTrackerState();
}

class _HardwareTrackerState extends State<HardwareTracker> {
  List<Map<String, String>> components = [
    {'type': 'CPU', 'name': 'AMD Ryzen 7 5800X'},
    {'type': 'GPU', 'name': 'NVIDIA RTX 3080'},
    {'type': 'RAM', 'name': '32GB DDR4'},
  ];

  void addComponent(String type, String name) {
    setState(() {
      components.add({'type': type, 'name': name});
    });
  }

  void removeComponent(int index) {
    setState(() {
      components.removeAt(index);
    });
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: EdgeInsets.all(16),
      children: [
        AnimatedCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Deine Hardware-Komponenten', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
              SizedBox(height: 8),
              Text('Füge Komponenten hinzu, bearbeite oder entferne sie.'),
            ],
          ),
        ),
        ...components.asMap().entries.map((entry) {
          int idx = entry.key;
          var comp = entry.value;
          return AnimatedCard(
            child: ListTile(
              leading: Icon(_iconForType(comp['type'] ?? ''), color: Colors.deepPurple),
              title: Text('${comp['type']}'),
              subtitle: Text('${comp['name']}'),
              trailing: IconButton(
                icon: Icon(Icons.delete, color: Colors.red),
                onPressed: () => removeComponent(idx),
                tooltip: 'Entfernen',
              ),
            ),
          );
        }).toList(),
      ],
    );
  }

  IconData _iconForType(String type) {
    switch (type) {
      case 'CPU': return Icons.memory;
      case 'GPU': return Icons.videogame_asset;
      case 'RAM': return Icons.storage;
      case 'Mainboard': return Icons.developer_board;
      case 'SSD': return Icons.sd_storage;
      default: return Icons.device_unknown;
    }
  }
}

class AddComponentDialog extends StatefulWidget {
  @override
  _AddComponentDialogState createState() => _AddComponentDialogState();
}

class _AddComponentDialogState extends State<AddComponentDialog> {
  String selectedType = 'CPU';
  String name = '';

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: Text('Komponente hinzufügen'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          DropdownButton<String>(
            value: selectedType,
            items: ['CPU', 'GPU', 'RAM', 'Mainboard', 'SSD']
                .map((type) => DropdownMenuItem(
                      value: type,
                      child: Text(type),
                    ))
                .toList(),
            onChanged: (val) {
              setState(() {
                selectedType = val ?? 'CPU';
              });
            },
          ),
          TextField(
            decoration: InputDecoration(labelText: 'Name/Modell'),
            onChanged: (val) => name = val,
          ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text('Abbrechen'),
        ),
        ElevatedButton(
          onPressed: () {
            if (name.trim().isNotEmpty) {
              Navigator.of(context).pop();
              (context.findAncestorStateOfType<_HardwareTrackerState>())?.addComponent(selectedType, name);
            }
          },
          child: Text('Hinzufügen'),
        ),
      ],
    );
  }
}

class AnimatedCard extends StatefulWidget {
  final Widget child;
  const AnimatedCard({required this.child});

  @override
  State<AnimatedCard> createState() => _AnimatedCardState();
}

class _AnimatedCardState extends State<AnimatedCard> with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _animation;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      duration: Duration(milliseconds: 700),
      vsync: this,
    );
    _animation = CurvedAnimation(parent: _controller, curve: Curves.easeOut);
    _controller.forward();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FadeTransition(
      opacity: _animation,
      child: Card(
        elevation: 6,
        margin: EdgeInsets.symmetric(vertical: 12),
        child: Padding(
          padding: EdgeInsets.all(16),
          child: widget.child,
        ),
      ),
    );
  }
}

class UpgradeAdviceScreen extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Upgrade-Beratung & Benchmarks'),
      ),
      body: ListView(
        padding: EdgeInsets.all(16),
        children: [
          AnimatedCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('KI-Upgrade-Tipps', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
                SizedBox(height: 8),
                Text('Basierend auf deiner Hardware erhältst du Empfehlungen für Upgrades und Optimierungen.'),
                SizedBox(height: 16),
                Text('Empfohlene Upgrades:', style: TextStyle(fontWeight: FontWeight.bold)),
                Text('- GPU: NVIDIA RTX 4080 (deutlich mehr Leistung für aktuelle Games)'),
                Text('- SSD: NVMe 2TB (schnellere Ladezeiten)'),
                Text('- RAM: 64GB DDR4 (für Streaming & Multitasking)'),
              ],
            ),
          ),
          AnimatedCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Benchmarks', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
                SizedBox(height: 8),
                Text('Vergleiche dein Setup mit anderen Nutzern und sieh, wie es in aktuellen Games abschneidet.'),
                SizedBox(height: 16),
                Text('Dein Score: 8.500 Punkte (Gaming-Benchmark)'),
                Text('Community-Durchschnitt: 7.200 Punkte'),
                SizedBox(height: 8),
                ElevatedButton(
                  onPressed: () {},
                  child: Text('Benchmarks aktualisieren'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class CommunityScreen extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Badges & Community'),
      ),
      body: ListView(
        padding: EdgeInsets.all(16),
        children: [
          AnimatedCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Deine Badges', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
                SizedBox(height: 8),
                Wrap(
                  spacing: 12,
                  children: [
                    BadgeWidget(icon: Icons.star, label: 'Pro-Gamer'),
                    BadgeWidget(icon: Icons.build, label: 'Hardware-Guru'),
                    BadgeWidget(icon: Icons.flash_on, label: 'Benchmark-König'),
                  ],
                ),
              ],
            ),
          ),
          AnimatedCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Leaderboard', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
                SizedBox(height: 8),
                ListTile(
                  leading: CircleAvatar(child: Text('1')), title: Text('Alex'), subtitle: Text('9.200 Punkte'),
                ),
                ListTile(
                  leading: CircleAvatar(child: Text('2')), title: Text('Sam'), subtitle: Text('8.800 Punkte'),
                ),
                ListTile(
                  leading: CircleAvatar(child: Text('3')), title: Text('Chris'), subtitle: Text('8.500 Punkte'),
                ),
              ],
            ),
          ),
          AnimatedCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Community-Feedback & Vorschläge', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
                SizedBox(height: 8),
                Text('Teile deine Ideen und Wünsche für die App!'),
                SizedBox(height: 8),
                FeedbackForm(),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class BadgeWidget extends StatelessWidget {
  final IconData icon;
  final String label;
  const BadgeWidget({required this.icon, required this.label});

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Icon(icon, size: 36, color: Colors.amber),
        SizedBox(height: 4),
        Text(label, style: TextStyle(fontSize: 14)),
      ],
    );
  }
}

class FeedbackForm extends StatefulWidget {
  @override
  _FeedbackFormState createState() => _FeedbackFormState();
}

class _FeedbackFormState extends State<FeedbackForm> {
  final _controller = TextEditingController();
  String? _submitted;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        TextField(
          controller: _controller,
          decoration: InputDecoration(
            labelText: 'Dein Vorschlag',
            border: OutlineInputBorder(),
          ),
          minLines: 2,
          maxLines: 4,
        ),
        SizedBox(height: 8),
        ElevatedButton(
          onPressed: () {
            setState(() {
              _submitted = _controller.text;
              _controller.clear();
            });
          },
          child: Text('Absenden'),
        ),
        if (_submitted != null && _submitted!.isNotEmpty)
          Padding(
            padding: EdgeInsets.only(top: 8),
            child: Text('Danke für deinen Vorschlag!', style: TextStyle(color: Colors.green)),
          ),
      ],
    );
  }
}
class BadgeWidget extends StatelessWidget {
  final IconData icon;
  final String label;
  const BadgeWidget({required this.icon, required this.label});

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Icon(icon, size: 36, color: Colors.amber),
        SizedBox(height: 4),
        Text(label, style: TextStyle(fontSize: 14)),
      ],
    );
  }
}

class FeedbackForm extends StatefulWidget {
  @override
  _FeedbackFormState createState() => _FeedbackFormState();
}

class _FeedbackFormState extends State<FeedbackForm> {
  final _controller = TextEditingController();
  String? _submitted;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        TextField(
          controller: _controller,
          decoration: InputDecoration(
            labelText: 'Dein Vorschlag',
            border: OutlineInputBorder(),
          ),
          minLines: 2,
          maxLines: 4,
        ),
        SizedBox(height: 8),
        ElevatedButton(
          onPressed: () {
            setState(() {
              _submitted = _controller.text;
              _controller.clear();
            });
          },
          child: Text('Absenden'),
        ),
        if (_submitted != null && _submitted!.isNotEmpty)
          Padding(
            padding: EdgeInsets.only(top: 8),
            child: Text('Danke für deinen Vorschlag!', style: TextStyle(color: Colors.green)),
          ),
      ],
    );
  }
}
import 'package:flutter/material.dart';
// ...existing code...

void main() {
  runApp(HardwareTrackerApp());
}

class HardwareTrackerApp extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Hardware Tracker',
      theme: ThemeData.dark().copyWith(
        primaryColor: Colors.deepPurple,
        colorScheme: ColorScheme.dark(
          primary: Colors.deepPurple,
          secondary: Colors.amber,
        ),
      ),
      home: HomeScreen(),
    );
  }
}

class HomeScreen extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Hardware Tracker'),
        actions: [
          IconButton(
            icon: Icon(Icons.nightlight_round),
            onPressed: () {}, // Dark Mode Toggle (Platzhalter)
          ),
        ],
      ),
      body: HardwareTracker(),
      floatingActionButton: FloatingActionButton(
        onPressed: () {
          showDialog(
            context: context,
            builder: (context) => AddComponentDialog(),
          );
        },
        child: Icon(Icons.add),
        tooltip: 'Komponente hinzufügen',
      ),
      drawer: Drawer(
        child: ListView(
          padding: EdgeInsets.zero,
          children: [
            DrawerHeader(
              decoration: BoxDecoration(color: Colors.deepPurple),
              child: Text('Menü', style: TextStyle(color: Colors.white, fontSize: 24)),
            ),
            ListTile(
              leading: Icon(Icons.memory),
              title: Text('Hardware-Tracker'),
              onTap: () {
                Navigator.pop(context);
              },
            ),
            ListTile(
              leading: Icon(Icons.trending_up),
              title: Text('Upgrade-Beratung & Benchmarks'),
              onTap: () {
                Navigator.pop(context);
                Navigator.push(
                  context,
                  MaterialPageRoute(builder: (context) => UpgradeAdviceScreen()),
                );
              },
            ),
            ListTile(
              leading: Icon(Icons.emoji_events),
              title: Text('Badges & Community'),
              onTap: () {
                Navigator.pop(context);
                Navigator.push(
                  context,
                  MaterialPageRoute(builder: (context) => CommunityScreen()),
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}

class AnimatedCard extends StatefulWidget {
  final Widget child;
  const AnimatedCard({required this.child});

  @override
  State<AnimatedCard> createState() => _AnimatedCardState();
}

class _AnimatedCardState extends State<AnimatedCard> with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _animation;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      duration: Duration(milliseconds: 700),
      vsync: this,
    );
    _animation = CurvedAnimation(parent: _controller, curve: Curves.easeOut);
    _controller.forward();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FadeTransition(
      opacity: _animation,
      child: Card(
        elevation: 6,
        margin: EdgeInsets.symmetric(vertical: 12),
        child: Padding(
          padding: EdgeInsets.all(16),
          child: widget.child,
        ),
      ),
    );
  }
}
}

class HardwareTracker extends StatefulWidget {
  @override
  _HardwareTrackerState createState() => _HardwareTrackerState();
}

class _HardwareTrackerState extends State<HardwareTracker> {
  List<Map<String, String>> components = [
    {'type': 'CPU', 'name': 'AMD Ryzen 7 5800X'},
    {'type': 'GPU', 'name': 'NVIDIA RTX 3080'},
    {'type': 'RAM', 'name': '32GB DDR4'},
  ];

  void addComponent(String type, String name) {
    setState(() {
      components.add({'type': type, 'name': name});
    });
  }

  void removeComponent(int index) {
    setState(() {
      components.removeAt(index);
    });
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: EdgeInsets.all(16),
      children: [
        AnimatedCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Deine Hardware-Komponenten', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
              SizedBox(height: 8),
              Text('Füge Komponenten hinzu, bearbeite oder entferne sie.'),
            ],
          ),
        ),
        ...components.asMap().entries.map((entry) {
          int idx = entry.key;
          var comp = entry.value;
          return AnimatedCard(
            child: ListTile(
              leading: Icon(_iconForType(comp['type'] ?? ''), color: Colors.deepPurple),
              title: Text('${comp['type']}'),
              subtitle: Text('${comp['name']}'),
              trailing: IconButton(
                icon: Icon(Icons.delete, color: Colors.red),
                onPressed: () => removeComponent(idx),
                tooltip: 'Entfernen',
              ),
            ),
          );
        }).toList(),
      ],
    );
  }

  IconData _iconForType(String type) {
    switch (type) {
      case 'CPU': return Icons.memory;
      case 'GPU': return Icons.videogame_asset;
      case 'RAM': return Icons.storage;
      case 'Mainboard': return Icons.developer_board;
      case 'SSD': return Icons.sd_storage;
      default: return Icons.device_unknown;
    }
  }
}

// ...existing code...
    return Scaffold(
      appBar: AppBar(
        title: Text('Upgrade-Beratung & Benchmarks'),
      ),
      body: ListView(
        padding: EdgeInsets.all(16),
        children: [
          AnimatedCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('KI-Upgrade-Tipps', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
                SizedBox(height: 8),
                Text('Basierend auf deiner Hardware erhältst du Empfehlungen für Upgrades und Optimierungen.'),
                SizedBox(height: 16),
                Text('Empfohlene Upgrades:', style: TextStyle(fontWeight: FontWeight.bold)),
                Text('- GPU: NVIDIA RTX 4080 (deutlich mehr Leistung für aktuelle Games)'),
                Text('- SSD: NVMe 2TB (schnellere Ladezeiten)'),
                Text('- RAM: 64GB DDR4 (für Streaming & Multitasking)'),
              ],
            ),
          ),
          AnimatedCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Benchmarks', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
                SizedBox(height: 8),
                Text('Vergleiche dein Setup mit anderen Nutzern und sieh, wie es in aktuellen Games abschneidet.'),
                SizedBox(height: 16),
                Text('Dein Score: 8.500 Punkte (Gaming-Benchmark)'),
                Text('Community-Durchschnitt: 7.200 Punkte'),
                SizedBox(height: 8),
                ElevatedButton(
                  onPressed: () {},
                  child: Text('Benchmarks aktualisieren'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class CommunityScreen extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Badges & Community'),
      ),
      body: ListView(
        padding: EdgeInsets.all(16),
        children: [
          AnimatedCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Deine Badges', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
                SizedBox(height: 8),
                Wrap(
                  spacing: 12,
                  children: [
                    BadgeWidget(icon: Icons.star, label: 'Pro-Gamer'),
                    BadgeWidget(icon: Icons.build, label: 'Hardware-Guru'),
                    BadgeWidget(icon: Icons.flash_on, label: 'Benchmark-König'),
                  ],
                ),
              ],
            ),
          ),
          AnimatedCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Leaderboard', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
                SizedBox(height: 8),
                ListTile(
                  leading: CircleAvatar(child: Text('1')), title: Text('Alex'), subtitle: Text('9.200 Punkte'),
                ),
                ListTile(
                  leading: CircleAvatar(child: Text('2')), title: Text('Sam'), subtitle: Text('8.800 Punkte'),
                ),
                ListTile(
                  leading: CircleAvatar(child: Text('3')), title: Text('Chris'), subtitle: Text('8.500 Punkte'),
                ),
              ],
            ),
          ),
          AnimatedCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Community-Feedback & Vorschläge', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
                SizedBox(height: 8),
                Text('Teile deine Ideen und Wünsche für die App!'),
                SizedBox(height: 8),
                FeedbackForm(),
              ],
            ),
          ),
        ],
      ),
    );
  }
// ...existing code...

class _AnimatedCardState extends State<AnimatedCard> with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _animation;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      duration: Duration(milliseconds: 700),
      vsync: this,
    );
    _animation = CurvedAnimation(parent: _controller, curve: Curves.easeOut);
    _controller.forward();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FadeTransition(
      opacity: _animation,
      child: Card(
        elevation: 6,
        margin: EdgeInsets.symmetric(vertical: 12),
        child: Padding(
          padding: EdgeInsets.all(16),
          child: widget.child,
        ),
      ),
    );
  }
}
}
